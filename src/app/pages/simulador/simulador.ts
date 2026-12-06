import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { LogoAtivo } from '../../components/logo-ativo/logo-ativo';
import { AuthService } from '../../services/auth.service';
import { JogadorService } from '../../services/jogador.service';
import {
  SimuladorService, Ativo, CarteiraInvestimentos, PerfilInvestidor, Questionario, TipoAtivo, Posicao, Historico, Periodo
} from '../../services/simulador.service';

/** Janela de investir / resgatar */
interface Operacao {
  tipo: 'investir' | 'resgatar';
  codigo: string;
  nome: string;
  preco: number;
  maximo: number;        // investir: moedas livres · resgatar: valor atual da posição
}

/**
 * Simulador de investimentos com preços reais e moedas do jogo.
 * Tudo é calculado no back (cotas, lucro, renda fixa rendendo pelo CDI/Selic); a tela só mostra e envia.
 */
@Component({
  selector: 'app-simulador',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DashboardLayout, LogoAtivo],
  templateUrl: './simulador.html'
})
export class Simulador implements OnInit {
  private simulador = inject(SimuladorService);
  private authService = inject(AuthService);
  private jogadorService = inject(JogadorService);
  private id = this.authService.getJogadorId();

  readonly filtros: { tipo: TipoAtivo | 'TODOS'; nome: string }[] = [
    { tipo: 'TODOS', nome: 'Todos' },
    { tipo: 'RENDA_FIXA', nome: 'Renda fixa' },
    { tipo: 'ACAO', nome: 'Ações' },
    { tipo: 'FII', nome: 'Fundos imobiliários' },
    { tipo: 'ETF', nome: 'Fundos de índice' },
    { tipo: 'CRIPTO', nome: 'Cripto' },
  ];
  readonly nomeTipo: Record<TipoAtivo, string> = {
    RENDA_FIXA: 'Renda fixa', ACAO: 'Ação', FII: 'Fundo imobiliário', ETF: 'Fundo de índice', CRIPTO: 'Cripto'
  };

  ativos = signal<Ativo[]>([]);
  carteira = signal<CarteiraInvestimentos | null>(null);
  perfil = signal<PerfilInvestidor | null>(null);
  carregando = signal(true);
  erro = signal('');
  filtro = signal<TipoAtivo | 'TODOS'>('TODOS');
  busca = signal('');

  ativosFiltrados = computed(() => {
    const f = this.filtro();
    const b = this.busca().trim().toLowerCase();
    return this.ativos().filter(a =>
      (f === 'TODOS' || a.tipo === f) &&
      (!b || a.codigo.toLowerCase().includes(b) || a.nome.toLowerCase().includes(b)));
  });

  // ── Operação (investir/resgatar) ──
  operacao = signal<Operacao | null>(null);
  valor: number | null = null;
  resgatarTudo = false;
  enviando = signal(false);
  erroOperacao = signal('');
  mensagem = signal('');      // aviso de sucesso no topo

  // ── Questionário de perfil ──
  questionario = signal<Questionario | null>(null);
  respostas: (number | null)[] = [];
  enviandoPerfil = signal(false);

  ngOnInit() { this.carregar(); }

  // ── Detalhe do ativo: gráfico de preço ──
  readonly periodos: { valor: Periodo; nome: string; frase: string }[] = [
    { valor: '5d', nome: '5 dias', frase: 'Nos últimos 5 dias' },
    { valor: '1mo', nome: '1 mês', frase: 'No último mês' },
    { valor: '3mo', nome: '3 meses', frase: 'Nos últimos 3 meses' },
  ];
  detalhe = signal<string | null>(null);            // código do ativo aberto
  periodo = signal<Periodo>('1mo');
  historico = signal<Historico | null>(null);
  carregandoHist = signal(false);
  erroHist = signal('');
  apontado = signal<number | null>(null);           // ponto sob o dedo/mouse
  private pedidoHist = 0;

  ativoAberto = computed(() => this.ativos().find(a => a.codigo === this.detalhe()) ?? null);
  posicaoAberta = computed(() => this.carteira()?.posicoes?.find(p => p.codigo === this.detalhe()) ?? null);

  /** Preço médio pago = quanto ainda está aplicado / cotas. Acima dele no gráfico = lucro. */
  precoMedio(p: Posicao | null): number | null {
    return p && p.cotas > 0 ? p.investido / p.cotas : null;
  }

  logoDe(codigo: string) { return this.ativos().find(a => a.codigo === codigo)?.logoUrl ?? null; }

  abrirDetalhe(codigo: string) {
    this.detalhe.set(codigo);
    this.apontado.set(null);
    this.buscarHistorico();
  }

  fecharDetalhe() { this.detalhe.set(null); this.historico.set(null); }

  trocarPeriodo(p: Periodo) {
    if (p === this.periodo()) return;
    this.periodo.set(p);
    this.buscarHistorico();
  }

  private buscarHistorico() {
    const codigo = this.detalhe();
    if (!codigo) return;
    const pedido = ++this.pedidoHist;
    this.carregandoHist.set(true);
    this.erroHist.set('');
    this.simulador.historico(codigo, this.periodo()).subscribe({
      next: h => { if (pedido !== this.pedidoHist) return; this.historico.set(h); this.carregandoHist.set(false); },
      error: e => {
        if (pedido !== this.pedidoHist) return;
        this.historico.set(null);
        this.carregandoHist.set(false);
        this.erroHist.set(e?.error?.erro ?? 'Não deu pra buscar o histórico agora. Tente de novo em instantes.');
      }
    });
  }

  /** Desenho do gráfico num SVG 320x150: linha, área embaixo e a linha do preço médio */
  grafico = computed(() => {
    const h = this.historico();
    if (!h || h.pontos.length < 2) return null;
    const W = 320, H = 150, M = 8;
    const precos = h.pontos.map(p => p.preco);
    const medio = this.precoMedio(this.posicaoAberta());
    const todos = medio ? [...precos, medio] : precos;
    let min = Math.min(...todos), max = Math.max(...todos);
    if (max - min < 1e-9) { max += 1; min -= 1; }
    const folga = (max - min) * 0.08;
    min -= folga; max += folga;
    const x = (i: number) => M + (i * (W - 2 * M)) / (precos.length - 1);
    const y = (v: number) => M + (1 - (v - min) / (max - min)) * (H - 2 * M);
    const linha = precos.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const subiu = precos[precos.length - 1] >= precos[0];
    return {
      W, H, linha,
      area: `${linha} L${x(precos.length - 1).toFixed(1)},${H - M} L${M},${H - M} Z`,
      cor: subiu ? '#34d399' : '#fb7185',
      subiu,
      yMedio: medio ? y(medio) : null,
      xs: precos.map((_, i) => x(i)),
      ys: precos.map(v => y(v)),
      minimo: Math.min(...precos),
      maximo: Math.max(...precos),
      inicio: precos[0],
      fim: precos[precos.length - 1],
    };
  });

  /** Dedo ou mouse em cima do gráfico: acha o dia mais perto */
  apontar(ev: PointerEvent, svg: Element) {
    const g = this.grafico();
    if (!g) return;
    const r = svg.getBoundingClientRect();
    const xv = ((ev.clientX - r.left) / r.width) * g.W;
    let melhor = 0;
    g.xs.forEach((xi, i) => { if (Math.abs(xi - xv) < Math.abs(g.xs[melhor] - xv)) melhor = i; });
    this.apontado.set(melhor);
  }

  fraseVariacao(): string {
    const g = this.grafico();
    const per = this.periodos.find(p => p.valor === this.periodo())!;
    if (!g) return '';
    const pct = g.inicio ? (g.fim / g.inicio - 1) * 100 : 0;
    if (Math.abs(pct) < 0.05) return `${per.frase}, ficou praticamente igual.`;
    return `${per.frase}, ${pct > 0 ? 'subiu' : 'caiu'} ${Math.abs(pct).toFixed(1).replace('.', ',')}%.`;
  }

  carregar() {
    forkJoin({
      ativos: this.simulador.ativos(),
      carteira: this.simulador.carteira(this.id),
      perfil: this.simulador.perfil(this.id).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ ativos, carteira, perfil }) => {
        this.ativos.set(ativos);
        this.carteira.set(carteira);
        this.perfil.set(perfil);
        this.carregando.set(false);
      },
      error: () => { this.erro.set('Não foi possível carregar o simulador agora.'); this.carregando.set(false); }
    });
  }

  // ── Investir / resgatar ──
  abrirInvestir(a: Ativo) {
    if (!a.disponivel || !a.precoAtual) return;
    this.abrir({ tipo: 'investir', codigo: a.codigo, nome: a.nome, preco: a.precoAtual, maximo: this.carteira()?.moedasLivres ?? 0 });
  }

  abrirResgatar(p: Posicao) {
    this.abrir({ tipo: 'resgatar', codigo: p.codigo, nome: p.nome, preco: p.precoAtual, maximo: p.valorAtual });
  }

  private abrir(op: Operacao) {
    this.operacao.set(op);
    this.valor = null;
    this.resgatarTudo = false;
    this.erroOperacao.set('');
  }

  fecharOperacao() { if (!this.enviando()) this.operacao.set(null); }

  /** Quantas cotas o valor digitado compra (ou vende) ao preço de agora */
  get cotasEstimadas(): number {
    const op = this.operacao();
    return op && this.valor && op.preco ? this.valor / op.preco : 0;
  }

  get valorValido(): boolean {
    const op = this.operacao();
    if (!op) return false;
    if (op.tipo === 'resgatar' && this.resgatarTudo) return true;
    return !!this.valor && this.valor > 0 && this.valor <= op.maximo + 0.000001;
  }

  confirmarOperacao() {
    const op = this.operacao();
    if (!op || !this.valorValido) return;
    this.enviando.set(true);
    this.erroOperacao.set('');
    const pedido = op.tipo === 'investir'
      ? this.simulador.investir(this.id, op.codigo, this.valor!)
      : this.simulador.resgatar(this.id, op.codigo, this.resgatarTudo ? undefined : this.valor!);
    pedido.subscribe({
      next: c => {
        this.carteira.set(c);
        this.jogadorService.notificarMoedas(c.moedasLivres);
        const extras = [...(c.missoesCumpridas ?? []).map(m => `missão "${m}" cumprida`),
                        ...(c.trofeusNovos ?? []).map(() => 'troféu novo!')];
        this.mensagem.set((op.tipo === 'investir' ? `Investimento em ${op.codigo} feito.` : `Resgate de ${op.codigo} feito.`)
          + (extras.length ? ' ' + extras.join(' · ') : ''));
        this.enviando.set(false);
        this.operacao.set(null);
      },
      error: e => {
        this.enviando.set(false);
        this.erroOperacao.set(e?.error?.erro ?? 'Não deu certo agora. Tente de novo.');
      }
    });
  }

  // ── Perfil de investidor ──
  abrirQuestionario() {
    this.simulador.questionario().subscribe(q => {
      this.respostas = q.perguntas.map(() => null);
      this.questionario.set(q);
    });
  }

  get questionarioCompleto(): boolean {
    return this.respostas.length > 0 && this.respostas.every(r => r !== null);
  }

  enviarPerfil() {
    if (!this.questionarioCompleto) return;
    this.enviandoPerfil.set(true);
    this.simulador.responderPerfil(this.id, this.respostas as number[]).subscribe({
      next: p => { this.perfil.set(p); this.questionario.set(null); this.enviandoPerfil.set(false); },
      error: () => this.enviandoPerfil.set(false)
    });
  }

  nomePerfil(p: string | null | undefined): string {
    return p ? p.charAt(0) + p.slice(1).toLowerCase() : '';
  }

  /** Preço com casas que fazem sentido: índice de renda fixa (1,0004) precisa de mais casas */
  formatoPreco(a: { tipo: TipoAtivo }): string {
    return a.tipo === 'RENDA_FIXA' ? '1.4-6' : '1.2-2';
  }
}

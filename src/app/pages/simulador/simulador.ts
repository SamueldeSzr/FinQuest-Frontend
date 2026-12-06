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
  SimuladorService, Ativo, CarteiraInvestimentos, PerfilInvestidor, Questionario, TipoAtivo, Posicao, Historico, Periodo, Evolucao
} from '../../services/simulador.service';

/** Janela de investir / resgatar */
interface Operacao {
  tipo: 'investir' | 'resgatar';
  codigo: string;
  nome: string;
  tipoAtivo: TipoAtivo;
  preco: number;
  maximo: number;        // investir: moedas livres · resgatar: valor atual da posição
  investido?: number;    // resgatar: quanto ainda está aplicado (pra mostrar o lucro do resgate)
}

/** Explicação curta de cada tipo de ativo, com o nível de risco (educativo, não é recomendação) */
interface InfoTipo { risco: string; corRisco: string; texto: string; }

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

  readonly infoTipo: Record<TipoAtivo, InfoTipo> = {
    RENDA_FIXA: { risco: 'Risco baixo', corRisco: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
      texto: 'Você empresta dinheiro (pro governo ou pra um banco) e ele te paga juros. Rende um pouquinho todo dia útil, pela taxa do CDI ou da Selic, e quase nunca cai.' },
    ETF: { risco: 'Risco médio', corRisco: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
      texto: 'Uma cesta com várias empresas de uma vez. Se uma delas cai, as outras seguram um pouco. Sobe e desce junto com a bolsa.' },
    FII: { risco: 'Risco médio', corRisco: 'text-sky-300 bg-sky-500/10 border-sky-500/30',
      texto: 'Um pedaço de um fundo dono de imóveis (shoppings, galpões, escritórios). A cota é negociada na bolsa, então sobe e desce todo dia.' },
    ACAO: { risco: 'Risco alto', corRisco: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
      texto: 'Um pedacinho de uma empresa. Se a empresa vai bem, a ação tende a subir. O preço muda todo dia, às vezes bastante.' },
    CRIPTO: { risco: 'Risco muito alto', corRisco: 'text-rose-300 bg-rose-500/10 border-rose-500/30',
      texto: 'Moeda digital, sem governo ou banco por trás. Pode subir ou cair muito em poucas horas.' },
  };

  /** Aba do celular: o que eu tenho x onde dá pra investir */
  aba = signal<'carteira' | 'investir'>('carteira');
  /** Explicação aberta (toque no "?"): uma por vez */
  ajuda = signal<string | null>(null);
  alternarAjuda(chave: string) { this.ajuda.set(this.ajuda() === chave ? null : chave); }
  comoFunciona = signal(false);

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

  // ── Evolução da carteira (gráfico do topo) ──
  periodoEvo = signal<Periodo>('1mo');
  codigoEvo = signal<string | null>(null);          // null = tudo junto
  evolucao = signal<Evolucao | null>(null);
  carregandoEvo = signal(false);
  erroEvo = signal('');
  apontadoEvo = signal<number | null>(null);
  private pedidoEvo = 0;

  trocarPeriodoEvo(p: Periodo) { if (p !== this.periodoEvo()) { this.periodoEvo.set(p); this.buscarEvolucao(); } }
  trocarCodigoEvo(c: string | null) { if (c !== this.codigoEvo()) { this.codigoEvo.set(c); this.buscarEvolucao(); } }

  buscarEvolucao() {
    const pedido = ++this.pedidoEvo;
    this.carregandoEvo.set(true);
    this.erroEvo.set('');
    this.apontadoEvo.set(null);
    this.simulador.evolucao(this.id, this.periodoEvo(), this.codigoEvo()).subscribe({
      next: e => { if (pedido !== this.pedidoEvo) return; this.evolucao.set(e); this.carregandoEvo.set(false); },
      error: e => {
        if (pedido !== this.pedidoEvo) return;
        this.evolucao.set(null);
        this.carregandoEvo.set(false);
        this.erroEvo.set(e?.error?.erro ?? 'Não deu pra montar o gráfico agora. Tente de novo em instantes.');
      }
    });
  }

  /** Números do topo: tudo junto, ou só o ativo escolhido no filtro */
  resumoEvo = computed(() => {
    const c = this.carteira();
    if (!c) return null;
    const cod = this.codigoEvo();
    if (!cod) return { valor: c.valorAtualInvestido, colocado: c.totalInvestido, lucro: c.lucroTotal };
    const p = c.posicoes.find(x => x.codigo === cod);
    return p ? { valor: p.valorAtual, colocado: p.investido, lucro: p.lucro } : { valor: 0, colocado: 0, lucro: 0 };
  });

  /** Desenho: linha do quanto valia, linha tracejada do quanto ele tinha colocado, bolinhas nas compras/resgates */
  graficoEvo = computed(() => {
    const e = this.evolucao();
    if (!e || e.pontos.length < 2) return null;
    // Celular: 2 de largura pra 1 de altura. Tela grande: bem mais largo, senão o gráfico ocupa a tela toda.
    const largo = typeof window !== 'undefined' && window.innerWidth >= 1024;
    const W = largo ? 900 : 340, H = largo ? 240 : 170, M = 10;
    const valores = e.pontos.map(p => p.valor), colocados = e.pontos.map(p => p.investido);
    let min = Math.min(...valores, ...colocados), max = Math.max(...valores, ...colocados);
    if (max - min < 0.01) { max += 1; min = Math.max(0, min - 1); }
    const folga = (max - min) * 0.12;
    min = Math.max(0, min - folga); max += folga;
    const n = valores.length;
    const x = (i: number) => M + (i * (W - 2 * M)) / (n - 1);
    const y = (v: number) => M + (1 - (v - min) / (max - min)) * (H - 2 * M);
    const linha = valores.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    // "Você colocou" muda em degrau: só no dia em que ele compra ou resgata
    const degrau = colocados.map((v, i) => i === 0 ? `M${x(0).toFixed(1)},${y(v).toFixed(1)}`
      : `L${x(i).toFixed(1)},${y(colocados[i - 1]).toFixed(1)} L${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const ultimo = e.pontos[n - 1];
    const noLucro = ultimo.valor >= ultimo.investido - 0.004;
    return {
      W, H, linha, degrau,
      area: `${linha} L${x(n - 1).toFixed(1)},${H - M} L${M},${H - M} Z`,
      cor: noLucro ? '#34d399' : '#fb7185',
      xs: valores.map((_, i) => x(i)),
      ys: valores.map(v => y(v)),
      marcas: e.operacoes.map(o => ({ ...o, cx: x(o.indice), cy: y(valores[o.indice]) })),
      topo: max, base: min,
    };
  });

  apontarEvo(ev: PointerEvent, svg: Element) {
    const g = this.graficoEvo();
    if (!g) return;
    const r = svg.getBoundingClientRect();
    const xv = ((ev.clientX - r.left) / r.width) * g.W;
    let melhor = 0;
    g.xs.forEach((xi, i) => { if (Math.abs(xi - xv) < Math.abs(g.xs[melhor] - xv)) melhor = i; });
    this.apontadoEvo.set(melhor);
  }

  pontoApontado = computed(() => {
    const i = this.apontadoEvo(), e = this.evolucao();
    if (i === null || !e) return null;
    const p = e.pontos[i];
    return { ...p, lucro: p.valor - p.investido, ops: e.operacoes.filter(o => o.indice === i) };
  });

  /** "No último mês, o mercado fez seu dinheiro ganhar R$ 0,40" */
  fraseEvolucao = computed(() => {
    const e = this.evolucao();
    if (!e || e.pontos.length < 2 || e.ganhoPeriodo === undefined) return null;
    const dias = { '5d': 5, '1mo': 30, '3mo': 91 }[e.periodo];
    const inicioPeriodo = new Date(); inicioPeriodo.setDate(inicioPeriodo.getDate() - dias);
    const primeiro = new Date(e.pontos[0].data.slice(0, 10) + 'T12:00:00');
    const quando = primeiro > inicioPeriodo
      ? `Desde a sua primeira compra (${primeiro.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })})`
      : this.periodos.find(p => p.valor === e.periodo)!.frase;
    const g = e.ganhoPeriodo;
    const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    if (Math.abs(g) < 0.005) return { texto: `${quando}, o mercado deixou seu dinheiro praticamente igual.`, sinal: 0 };
    return { texto: `${quando}, o mercado fez seu dinheiro ${g > 0 ? 'ganhar' : 'perder'} ${brl(Math.abs(g))}.`, sinal: g > 0 ? 1 : -1 };
  });

  /** Data do eixo: "05/12" ou "agora" */
  rotuloData(p: { data: string; agora?: boolean } | undefined): string {
    if (!p) return '';
    if (p.agora) return 'agora';
    const d = new Date(p.data.length > 10 ? p.data : p.data + 'T12:00:00');
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  }

  /** Tipo escolhido no filtro de "Onde investir" (null = Todos) */
  tipoSel = computed<TipoAtivo | null>(() => this.filtro() === 'TODOS' ? null : this.filtro() as TipoAtivo);

  irParaTopo() {
    setTimeout(() => document.getElementById('titulo-evolucao')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  irParaInvestir() {
    this.aba.set('investir');
    setTimeout(() => document.getElementById('abas-simulador')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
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
        if (!carteira.posicoes?.length) { this.aba.set('investir'); this.comoFunciona.set(true); }
        this.buscarEvolucao();
      },
      error: () => { this.erro.set('Não foi possível carregar o simulador agora.'); this.carregando.set(false); }
    });
  }

  // ── Investir / resgatar ──
  abrirInvestir(a: Ativo) {
    if (!a.disponivel || !a.precoAtual) return;
    this.abrir({ tipo: 'investir', codigo: a.codigo, nome: a.nome, tipoAtivo: a.tipo, preco: a.precoAtual, maximo: this.carteira()?.moedasLivres ?? 0 });
  }

  abrirResgatar(p: Posicao) {
    this.abrir({ tipo: 'resgatar', codigo: p.codigo, nome: p.nome, tipoAtivo: p.tipo, preco: p.precoAtual, maximo: p.valorAtual, investido: p.investido });
  }

  private abrir(op: Operacao) {
    this.operacao.set(op);
    this.valor = null;
    this.resgatarTudo = false;
    this.cenario = op.tipoAtivo === 'CRIPTO' ? 20 : 10;
    this.erroOperacao.set('');
  }

  fecharOperacao() { if (!this.enviando()) this.operacao.set(null); }

  /** Quantas cotas o valor digitado compra (ou vende) ao preço de agora */
  get cotasEstimadas(): number {
    const op = this.operacao();
    return op && this.valor && op.preco ? this.valor / op.preco : 0;
  }

  /** Botões de valor pronto: 10, 50, 100, metade e tudo (só os que cabem no máximo) */
  atalhos(op: Operacao): { nome: string; valor: number }[] {
    const m = Math.floor(op.maximo * 100) / 100;
    const fixos = [10, 50, 100].filter(v => v < m).map(v => ({ nome: `R$ ${v}`, valor: v }));
    const fim = [{ nome: 'Metade', valor: Math.floor(m * 50) / 100 }, { nome: 'Tudo', valor: m }].filter(a => a.valor >= 1);
    return [...fixos, ...fim];
  }

  /** Valor que vale pra conta (resgatar tudo = posição inteira) */
  get valorEfetivo(): number {
    const op = this.operacao();
    if (!op) return 0;
    if (op.tipo === 'resgatar' && this.resgatarTudo) return op.maximo;
    return this.valor && this.valor > 0 ? this.valor : 0;
  }

  /** "E se o preço mudar?": % que ele arrasta no controle */
  cenario = 10;

  get valorNoCenario(): number { return this.valorEfetivo * (1 + this.cenario / 100); }

  /** Resgate: quanto do valor é o que ele colocou e quanto é lucro (ou prejuízo) */
  get partesResgate(): { colocado: number; lucro: number } | null {
    const op = this.operacao();
    if (!op || op.tipo !== 'resgatar' || !op.investido || !op.maximo) return null;
    const fracao = Math.min(1, this.valorEfetivo / op.maximo);
    const colocado = op.investido * fracao;
    return { colocado, lucro: this.valorEfetivo - colocado };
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
        if (this.codigoEvo() && !c.posicoes.some(p => p.codigo === this.codigoEvo())) this.codigoEvo.set(null);
        if (op.tipo === 'investir') this.aba.set('carteira');
        this.buscarEvolucao();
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

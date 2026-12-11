import { Component, signal, computed, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AulaPaginas } from '../../components/aula-paginas/aula-paginas';
import { AuthService } from '../../services/auth.service';
import { JogadorService } from '../../services/jogador.service';
import { environment } from '../../../environments/environment';
import { GamificacaoService, EstadoVidas, ResultadoLicao, TrilhaDoJogador, ProgressoLicao, ItemConferido } from '../../services/gamificacao.service';

interface Termo    { id: number; nome: string; definicao: string; exemplo?: string; ordem: number; }
// respostaCorreta: índice da certa. -1 = o back não manda o gabarito (o normal agora): quem confere é POST /questoes/{id}/conferir
// tipo: escolha (A a D), golpe (cada item é uma mensagem: golpe ou seguro), ordenar (pôr os itens em ordem), calcular (digita o valor).
// alternativas: as alternativas, as mensagens ou os itens a ordenar. dados: extras do tipo (rótulos do ordenar, prefixo do calcular).
type TipoQuestao = 'escolha' | 'golpe' | 'ordenar' | 'calcular';
interface DadosQuestao { topo?: string; base?: string; prefixo?: string; sufixo?: string; }
interface Questao  { idQuestao: number; tipo: TipoQuestao; enunciado: string; alternativas: string[]; respostaCorreta: number; dados: DadosQuestao; }
interface Licao    { idLicao: number; titulo: string; conteudo: string; recompensaXP: number; recompensaCredito: number; concluida: boolean; questoes: Questao[]; termos: Termo[]; }
// liberada/concluidas/total vêm do back (GET /niveis/jogador/{id}): a trilha abre quando a anterior é concluída
interface Nivel    { numNivel: number; titulo: string; liberada: boolean; concluidas: number; total: number; licoes: Licao[]; }

type Fase = 'aula' | 'quiz' | 'concluida';

// ── Mapa de lições ──
// Tudo é desenhado num SVG de 320 de largura (escala sozinho no celular e no PC).
// Semiótica: bandeira verde = lição feita, círculo com ▶ = dá pra jogar, cadeado = trancada.
// O personagem (uma moeda de R$, o mesmo signo do logo) anda pelo caminho até a lição tocada.
type EstadoPonto = 'feita' | 'atual' | 'aberta' | 'trancada';
interface PontoMapa {
  indice: number; licao: Licao; nivel: Nivel; ordem: number;
  x: number; y: number; estado: EstadoPonto; rotulo: string;
}
interface FaixaMapa { nivel: Nivel; y: number; altura: number; titulo: string; chao: number; }
interface TrechoMapa { d: string; feito: boolean; }
interface EnfeiteMapa { x: number; y: number; tipo: string; }

/** Peças pixel art (public/pixel/enfeite_*.png): o cenário fala de dinheiro sem precisar de texto */
const ENFEITES = ['arvore', 'cofrinho', 'moita', 'banco', 'moedas', 'casa', 'placa', 'casa_moeda', 'bau'];

const LARGURA_MAPA = 320;
const LARGURA_LARGA = 900;          // menor que a tela: o SVG escala e tudo fica maior
const COLUNAS = [160, 240, 160, 80];          // zigue-zague do caminho

const LETRAS = ['A', 'B', 'C', 'D'];

@Component({
  selector: 'app-trilhas',
  standalone: true,
  imports: [CommonModule, DashboardLayout, AulaPaginas],
  templateUrl: './trilhas.html',
  styleUrls: ['./trilhas.css']
})
export class Trilhas implements OnInit, OnDestroy {
  private http           = inject(HttpClient);
  private authService    = inject(AuthService);
  private jogadorService = inject(JogadorService);
  private gamificacao    = inject(GamificacaoService);
  private apiUrl         = environment.apiUrl;
  private route          = inject(ActivatedRoute);
  private router         = inject(Router);


  niveis         = signal<Nivel[]>([]);
  carregando     = signal(true);
  licaoAtiva     = signal<Licao | null>(null);
  fase           = signal<Fase>('aula');

  // Quiz state
  // As questões são feitas na ordem de "fila". Errou: a questão volta pro fim da fila (revisão) e só
  // sai de lá quando o jogador acerta. questaoIndex é a posição na fila.
  fila           = signal<number[]>([]);
  questaoIndex   = signal(0);
  ordemAlt       = signal<number[]>([0, 1, 2, 3]);  // na revisão as alternativas vêm embaralhadas
  explicacao     = signal<string | null>(null);     // da alternativa escolhida
  explicacaoCerta = signal<string | null>(null);    // da certa (mostrada quando errou)
  resposta       = signal<number | null>(null);
  feedback       = signal<'correta' | 'incorreta' | null>(null);
  acertos        = signal(0);
  certa          = signal<number | null>(null);   // índice da alternativa certa, revelado depois de responder
  conferindo     = signal(false);                 // esperando o back conferir a resposta
  erroResposta   = signal('');

  // Novos tipos de questão
  ordemItens     = signal<number[]>([]);          // golpe: ordem das mensagens na tela; ordenar: a ordem que o jogador montou
  golpeResp      = signal<('G' | 'S' | null)[]>([]); // golpe: G ou S por mensagem, no índice original
  valorDigitado  = signal('');                    // calcular
  itensConferidos = signal<ItemConferido[] | null>(null); // golpe/ordenar: o que o back devolveu, item por item
  valorCerto     = signal<string | null>(null);   // calcular: o valor certo, revelado depois de responder
  arrastando     = signal<number | null>(null);   // ordenar: posição do item sendo arrastado (mouse)

  // Vidas reais do jogador (back): errar gasta 1, recarregam com o tempo, dá pra comprar com moedas
  estadoVidas    = signal<EstadoVidas | null>(null);
  vidas          = computed(() => this.estadoVidas()?.vidas ?? 0);
  semVidas       = signal(false);   // aviso "sem vidas" na tela
  erroVidas      = signal('');

  // Resultado da conclusão (POST /progresso/concluir)
  resultado      = signal<ResultadoLicao | null>(null);
  concluindo     = signal(false);
  erroConclusao  = signal('');
  private nomesTrofeus: Record<string, string> = {};

  // Aviso de trilha bloqueada
  aviso          = signal('');

  // Saída com confirmação (heurística 3: controle e liberdade, sem perder progresso por engano)
  confirmarSaida = signal(false);

  // ── Mapa ──
  posicao        = signal(0);                       // índice do ponto onde o personagem está
  personagem     = signal({ x: COLUNAS[0], y: 0 });
  direcao        = signal<1 | -1>(1);               // pra onde ele olha
  andando        = signal(false);
  selecionado    = signal<PontoMapa | null>(null);  // ficha da lição tocada
  private ultimaFeita: number | null = null;        // lição que acabou de fazer (pra ele andar até a próxima)
  private diretoProQuiz = false;                  // ?quiz=1: veio da aba Aulas, já leu a aula
  /** Prévia da aula na ficha do mapa: tira as marcas "##" e "**" do texto */
  previa(texto: string): string { return (texto ?? '').replace(/^##[ \t]+/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim(); }
  private licaoPedida: number | null = null;        // ?licao=ID vindo do Dashboard
  private quadro = 0;

  // PC (tela larga): o caminho corre na horizontal, cobrindo a largura toda, e cada trilha vira uma faixa.
  // Celular: o caminho desce em zigue-zague numa coluna de 320.
  largo = signal(typeof matchMedia !== 'undefined' && matchMedia('(min-width: 1024px)').matches);

  mapa = computed(() => this.largo() ? this.montarLargo() : this.montarEstreito());
  /** Tamanho das peças pixel art: no PC o mapa é largo e as peças crescem pra não ficarem miúdas */
  esc = computed(() => this.largo() ? 1.45 : 1);

  private estadoDe(nivel: Nivel, licao: Licao, marcado: { atual: boolean }): EstadoPonto {
    let estado: EstadoPonto = !nivel.liberada ? 'trancada' : licao.concluida ? 'feita' : 'aberta';
    if (estado === 'aberta' && !marcado.atual) { estado = 'atual'; marcado.atual = true; }
    return estado;
  }

  private encurtar(t: string, max: number) { return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t; }

  /** Botão pixel art de cada estado da lição (public/pixel/no_*.png) */
  imagemPonto(estado: string): string {
    const nome = ({ feita: 'concluido', trancada: 'bloqueado', atual: 'atual' } as Record<string, string>)[estado] ?? 'disponivel';
    return '/pixel/no_' + nome + '.png';
  }

  private trechosDe(pontos: PontoMapa[]): TrechoMapa[] {
    const trechos: TrechoMapa[] = [];
    for (let i = 1; i < pontos.length; i++) {
      const a = pontos[i - 1], b = pontos[i];
      const [c1, c2] = this.controles(a, b);
      trechos.push({ d: `M${a.x},${a.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}`,
                     feito: a.estado === 'feita' && b.estado !== 'trancada' });
    }
    return trechos;
  }

  /** Pontos de controle da curva: seguem o eixo em que o caminho mais anda (vertical no celular, horizontal no PC) */
  private controles(a: { x: number; y: number }, b: { x: number; y: number }) {
    const dx = b.x - a.x, dy = b.y - a.y;
    return Math.abs(dx) > Math.abs(dy)
      ? [{ x: a.x + dx / 2, y: a.y }, { x: b.x - dx / 2, y: b.y }]
      : [{ x: a.x, y: a.y + dy / 2 }, { x: b.x, y: b.y - dy / 2 }];
  }

  private montarEstreito() {
    const pontos: PontoMapa[] = [];
    const faixas: FaixaMapa[] = [];
    const enfeites: EnfeiteMapa[] = [];
    const marcado = { atual: false };
    let y = 24;
    this.niveis().forEach((nivel, n) => {
      const inicio = y;
      y += 150;                                       // letreiro da trilha + espaço pro personagem em pé na 1ª lição (a cabeça dele fica 11px abaixo do letreiro)
      nivel.licoes.forEach((licao, ordem) => {
        const i = pontos.length;
        const x = COLUNAS[i % COLUNAS.length];
        pontos.push({ indice: i, licao, nivel, ordem, x, y, estado: this.estadoDe(nivel, licao, marcado), rotulo: this.encurtar(licao.titulo, 24) });
        enfeites.push({ x: x <= 160 ? 282 - (i % 3) * 8 : 38 + (i % 3) * 8, y: y + 10,
                        tipo: ENFEITES[i % ENFEITES.length] });
        y += 104;
      });
      y += 8;
      faixas.push({ nivel, y: inicio, altura: y - inicio - 16,
                    titulo: this.encurtar(nivel.titulo, 26), chao: n % 6 + 1 });
    });
    return { largura: LARGURA_MAPA, pontos, faixas, trechos: this.trechosDe(pontos), enfeites, altura: y + 10 };
  }

  /** PC: cada trilha é uma faixa larga; as lições se espalham pela largura, em onda, e a direção alterna (vai e volta) */
  private montarLargo() {
    const W = LARGURA_LARGA, MARGEM = 110, POR_LINHA = 5;
    const pontos: PontoMapa[] = [];
    const faixas: FaixaMapa[] = [];
    const enfeites: EnfeiteMapa[] = [];
    const marcado = { atual: false };
    let y = 24;
    let linhaGlobal = 0;
    this.niveis().forEach((nivel, n) => {
      const inicio = y;
      y += 215;                                       // letreiro + espaço pro personagem (ele não pode cobrir o letreiro)
      for (let ini = 0; ini < nivel.licoes.length; ini += POR_LINHA) {
        const linha = nivel.licoes.slice(ini, ini + POR_LINHA);
        const passo = linha.length > 1 ? (W - 2 * MARGEM) / (Math.max(linha.length, 3) - 1) : 0;
        const largura = passo * (linha.length - 1);
        const esquerda = (W - largura) / 2;
        const praDireita = linhaGlobal % 2 === 0;
        linha.forEach((licao, j) => {
          const i = pontos.length;
          const x = praDireita ? esquerda + j * passo : W - esquerda - j * passo;
          const yOnda = y + (j % 2 === 0 ? -22 : 22);
          pontos.push({ indice: i, licao, nivel, ordem: ini + j, x, y: yOnda, estado: this.estadoDe(nivel, licao, marcado),
                        rotulo: this.encurtar(licao.titulo, 30) });
          if (j < linha.length - 1) {
            const xm = x + (praDireita ? passo / 2 : -passo / 2);
            enfeites.push({ x: xm, y: yOnda + (j % 2 === 0 ? 105 : -82), tipo: ENFEITES[i % ENFEITES.length] });
          }
        });
        enfeites.push({ x: praDireita ? 50 : W - 50, y: y + 125, tipo: linhaGlobal % 2 ? 'moita' : 'arvore' });
        y += 215;
        linhaGlobal++;
      }
      faixas.push({ nivel, y: inicio, altura: y - inicio - 40,
                    titulo: this.encurtar(nivel.titulo, 26), chao: n % 6 + 1 });
      y += 10;
    });
    return { largura: W, pontos, faixas, trechos: this.trechosDe(pontos), enfeites, altura: y };
  }

  totalLicoes  = computed(() => this.mapa().pontos.length);
  totalFeitas  = computed(() => this.mapa().pontos.filter(p => p.estado === 'feita').length);

  // Aula state

  questaoAtual = computed(() => {
    const l = this.licaoAtiva();
    const i = this.fila()[this.questaoIndex()];
    return l && i !== undefined ? l.questoes[i] : null;
  });

  /** Alternativas na ordem em que aparecem na tela (embaralhadas na revisão) */
  alternativasNaTela = computed(() => {
    const q = this.questaoAtual();
    return q ? this.ordemAlt().filter(i => i < q.alternativas.length).map(i => q.alternativas[i]) : [];
  });

  tipoAtual = computed<TipoQuestao>(() => this.questaoAtual()?.tipo ?? 'escolha');

  /** Dá pra confirmar: escolheu a alternativa, classificou todas as mensagens ou digitou um valor */
  podeConfirmar = computed(() => {
    switch (this.tipoAtual()) {
      case 'golpe':    return this.golpeResp().length > 0 && this.golpeResp().every(x => x !== null);
      case 'ordenar':  return this.ordemItens().length > 0;
      case 'calcular': return this.valorDigitado().trim().length > 0;
      default:         return this.resposta() !== null;
    }
  });

  textoConfirmar = computed(() => {
    if (this.conferindo()) return 'Conferindo...';
    if (this.podeConfirmar()) return 'Confirmar';
    return ({ golpe: 'Classifique todas as mensagens', calcular: 'Digite o valor', ordenar: 'Confirmar', escolha: 'Escolha uma alternativa' } as Record<TipoQuestao, string>)[this.tipoAtual()];
  });

  /** Já passou da primeira rodada: agora são as questões erradas voltando */
  emRevisao = computed(() => this.questaoIndex() >= (this.licaoAtiva()?.questoes.length ?? 0));
  faltamNaRevisao = computed(() => this.fila().length - this.questaoIndex());

  progressoLicao = computed(() => {
    const l = this.licaoAtiva();
    return l ? (Math.min(this.questaoIndex(), l.questoes.length) / l.questoes.length) * 100 : 0;
  });

  ngOnInit() {
    const pedida = Number(this.route.snapshot.queryParamMap.get('licao'));
    this.licaoPedida = pedida > 0 ? pedida : null;
    this.diretoProQuiz = this.route.snapshot.queryParamMap.get('quiz') === '1';
    this.telaLarga?.addEventListener('change', this.aoMudarTela);
    this.carregarDados();
    // Comprou vida pelo cabeçalho no meio da lição: o coração daqui acompanha
    this.subVidas = this.gamificacao.vidas$.subscribe(v => { if (v) this.estadoVidas.set(v); });
  }

  // Girou o tablet ou redimensionou a janela: troca o desenho do mapa e recoloca o personagem
  private telaLarga = typeof matchMedia !== 'undefined' ? matchMedia('(min-width: 1024px)') : null;
  private aoMudarTela = (e: MediaQueryListEvent) => {
    cancelAnimationFrame(this.quadro);
    this.andando.set(false);
    this.largo.set(e.matches);
    this.colocarEm(this.posicao());
  };

  private subVidas?: { unsubscribe(): void };

  ngOnDestroy() {
    this.subVidas?.unsubscribe();
    cancelAnimationFrame(this.quadro);
    this.telaLarga?.removeEventListener('change', this.aoMudarTela);
  }

  /**
   * Mapa inteiro numa chamada só (GET /niveis/mapa): trilhas, lições, termos, questões e o que já foi concluído.
   * Se o back ainda não tiver essa rota (deploy do back atrasado), cai no jeito antigo, lição por lição.
   */
  carregarDados() {
    const jogadorId = this.authService.getJogadorId();
    forkJoin({
      mapa:    this.gamificacao.mapa(jogadorId),
      vidas:   this.gamificacao.vidas(jogadorId).pipe(catchError(() => of(null))),
      trofeus: this.gamificacao.catalogoTrofeus(jogadorId).pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ mapa, vidas, trofeus }) => {
        this.estadoVidas.set(vidas);
        this.gamificacao.notificarVidas(vidas);
        trofeus.forEach(t => this.nomesTrofeus[t.codigo] = t.titulo);
        const licoes = mapa.flatMap(t => t.licoes);
        const questoes: Record<number, any[]> = {};
        const termos: Record<number, any[]> = {};
        licoes.forEach(l => { questoes[l.id] = l.questoes; termos[l.id] = l.termos; });
        const estado: Record<number, TrilhaDoJogador> = {};
        mapa.forEach(t => estado[t.id] = t);
        const concluidas = new Set(licoes.filter(l => l.concluida).map(l => l.id));
        this.montar(mapa, licoes, questoes, termos, estado, concluidas);
      },
      error: () => this.carregarDadosLicaoPorLicao()
    });
  }

  /** Jeito antigo (uma requisição de questões e uma de termos por lição): só como reserva. */
  private carregarDadosLicaoPorLicao() {
    const jogadorId = this.authService.getJogadorId();
    forkJoin({
      niveis:   this.http.get<any[]>(`${this.apiUrl}/niveis/listar`),
      licoes:   this.http.get<any[]>(`${this.apiUrl}/licoes/listar`),
      trilhas:  this.gamificacao.trilhas(jogadorId).pipe(catchError(() => of([] as TrilhaDoJogador[]))),
      feitos:   this.gamificacao.progresso(jogadorId).pipe(catchError(() => of([] as ProgressoLicao[]))),
      vidas:    this.gamificacao.vidas(jogadorId).pipe(catchError(() => of(null))),
      trofeus:  this.gamificacao.catalogoTrofeus(jogadorId).pipe(catchError(() => of([])))
    }).subscribe({
      next: ({ niveis: nd, licoes: ld, trilhas, feitos, vidas, trofeus }) => {
        this.estadoVidas.set(vidas);
        this.gamificacao.notificarVidas(vidas);
        trofeus.forEach(t => this.nomesTrofeus[t.codigo] = t.titulo);
        const concluidas = new Set(feitos.filter(p => p.concluida).map(p => p.licaoId));
        const estado: Record<number, TrilhaDoJogador> = {};
        trilhas.forEach(t => estado[t.id] = t);

        const ids = ld.map((l: any) => l.id);
        if (!ids.length) { this.montar(nd, ld, {}, {}, estado, concluidas); return; }

        const questaoReqs: Record<number, any> = {};
        const termoReqs:   Record<number, any> = {};
        ids.forEach((id: number) => {
          questaoReqs[id] = this.http.get<any[]>(`${this.apiUrl}/questoes/licao/${id}`).pipe(catchError(() => of([])));
          termoReqs[id]   = this.http.get<any[]>(`${this.apiUrl}/termos/licao/${id}`).pipe(catchError(() => of([])));
        });

        forkJoin({
          questoes: forkJoin(questaoReqs),
          termos:   forkJoin(termoReqs)
        }).subscribe({
          next: ({ questoes, termos }) =>
            this.montar(nd, ld, questoes as Record<number, any[]>, termos as Record<number, any[]>, estado, concluidas),
          error: () => this.montar(nd, ld, {}, {}, estado, concluidas)
        });
      },
      error: () => { this.carregarMockados(); this.carregando.set(false); }
    });
  }

  private montar(nd: any[], ld: any[], qPorLicao: Record<number, any[]>, tPorLicao: Record<number, any[]>,
                 estado: Record<number, TrilhaDoJogador>, concluidas: Set<number>) {
    const niveis: Nivel[] = nd.map(n => ({
      numNivel:   n.numeroNivel,
      titulo:     n.titulo,
      // Sem resposta do back, só a 1ª trilha fica aberta (o back recusa as outras de qualquer jeito)
      liberada:   estado[n.id]?.liberada ?? n.numeroNivel === 1,
      concluidas: estado[n.id]?.licoesConcluidas ?? 0,
      total:      estado[n.id]?.totalLicoes ?? ld.filter((l: any) => l.nivelId === n.id).length,
      licoes:     ld.filter((l: any) => l.nivelId === n.id)
                    .sort((a: any, b: any) => (a.ordemNoNivel ?? 0) - (b.ordemNoNivel ?? 0))
                    .map((l: any) => ({
        idLicao:           l.id,
        titulo:            l.titulo,
        conteudo:          l.conteudo ?? '',
        recompensaXP:      l.xpRecompensa    ?? 100,
        recompensaCredito: l.moedaRecompensa ?? 25,
        concluida:         concluidas.has(l.id),
        termos: (tPorLicao[l.id] ?? []).map((t: any) => ({
          id:       t.id,
          nome:     t.nome,
          definicao: t.definicao,
          exemplo:  t.exemplo ?? null,
          ordem:    t.ordem   ?? 0
        })),
        questoes: (qPorLicao[l.id] ?? []).map((q: any) => ({
          idQuestao:       q.id,
          tipo:            (['golpe', 'ordenar', 'calcular'].includes(q.tipo) ? q.tipo : 'escolha') as TipoQuestao,
          enunciado:       q.enunciado,
          alternativas:    [q.alternativaA, q.alternativaB, q.alternativaC, q.alternativaD].filter(Boolean),
          respostaCorreta: ['A','B','C','D'].indexOf(q.respostaCorreta),
          dados:           this.lerDados(q.dados)
        }))
      }))
    }));
    niveis.sort((a, b) => a.numNivel - b.numNivel);
    this.niveis.set(niveis);
    this.carregando.set(false);
    this.posicionarPersonagem();
  }

  private lerDados(texto: any): DadosQuestao {
    if (!texto) return {};
    try { return typeof texto === 'string' ? JSON.parse(texto) : texto; } catch { return {}; }
  }

  // ── Mapa: personagem ─────────────────────────────────────────────────────
  /** Coloca o personagem na lição da vez. Se acabou de fazer uma, começa nela e anda até a próxima. */
  private posicionarPersonagem() {
    const pontos = this.mapa().pontos;
    if (!pontos.length) return;
    let alvo = pontos.findIndex(p => p.estado === 'atual');
    if (alvo < 0) {                                           // tudo feito (ou tudo trancado)
      const feitas = pontos.filter(p => p.estado === 'feita');
      alvo = feitas.length ? feitas[feitas.length - 1].indice : 0;
    }
    const pedida = this.licaoPedida !== null ? pontos.find(p => p.licao.idLicao === this.licaoPedida) : undefined;
    this.licaoPedida = null;
    if (pedida && pedida.estado !== 'trancada') {
      this.colocarEm(pedida.indice);
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
      this.iniciarLicao(pedida.licao, pedida.nivel);
      if (this.diretoProQuiz && this.fase() === 'aula') this.iniciarQuiz();
      this.diretoProQuiz = false;
      return;
    }
    const origem = this.ultimaFeita !== null ? pontos.findIndex(p => p.licao.idLicao === this.ultimaFeita) : -1;
    this.ultimaFeita = null;
    this.colocarEm(origem >= 0 ? origem : alvo);
    this.rolarAtePersonagem();
    if (origem >= 0 && origem !== alvo) setTimeout(() => this.andarAte(alvo), 450);
  }

  private colocarEm(i: number) {
    const p = this.mapa().pontos[i];
    if (!p) return;
    this.posicao.set(i);
    this.personagem.set({ x: p.x, y: p.y });
  }

  private rolarAtePersonagem() {
    setTimeout(() => document.getElementById('personagem-mapa')
      ?.scrollIntoView({ block: 'center', behavior: this.menosMovimento() ? 'auto' : 'smooth' }), 80);
  }

  private menosMovimento(): boolean {
    return typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /** Ponto na curva entre duas lições (mesma curva desenhada no caminho) */
  private naCurva(a: PontoMapa, b: PontoMapa, t: number) {
    const u = 1 - t;
    const [c1, c2] = this.controles(a, b);
    return {
      x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x,
      y: u * u * u * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * b.y
    };
  }

  /** Anda de lição em lição pelo caminho até o destino (não pula: passa por cada uma) */
  private andarAte(destino: number, aoChegar?: () => void) {
    const pontos = this.mapa().pontos;
    const origem = this.posicao();
    if (origem === destino || this.menosMovimento()) {
      this.colocarEm(destino); aoChegar?.(); return;
    }
    const passo = destino > origem ? 1 : -1;
    const duracao = Math.max(140, Math.min(420, 2400 / Math.abs(destino - origem)));
    this.andando.set(true);
    const seguir = (de: number) => {
      if (de === destino) { this.andando.set(false); aoChegar?.(); return; }
      const para = de + passo;
      const a = pontos[Math.min(de, para)], b = pontos[Math.max(de, para)];
      const xDestino = pontos[para].x, xOrigem = pontos[de].x;
      if (xDestino !== xOrigem) this.direcao.set(xDestino > xOrigem ? 1 : -1);
      const t0 = performance.now();
      const animar = (agora: number) => {
        const t = Math.min((agora - t0) / duracao, 1);
        this.personagem.set(this.naCurva(a, b, passo > 0 ? t : 1 - t));
        if (t < 1) this.quadro = requestAnimationFrame(animar);
        else { this.posicao.set(para); seguir(para); }
      };
      this.quadro = requestAnimationFrame(animar);
    };
    seguir(origem);
  }

  /** Tocou numa lição do mapa: trancada só explica; aberta faz o personagem andar até lá e abre a ficha */
  // No PC a ficha fica do lado oposto da lição tocada, pra não tapar o ponto nem o personagem.
  fichaNaEsquerda(p: PontoMapa) { return p.x > this.mapa().largura / 2; }

  // Rótulo fica centrado embaixo da lição e só desliza o necessário pra não ser cortado na borda do mapa.
  // Largura estimada: Atkinson negrito 14px dá uns 7,7px por letra (no espaço do ponto, antes da escala).
  ancoraRotulo(p: PontoMapa): { x: number; a: string } {
    const e = this.esc(), w = this.mapa().largura, borda = 12;
    const meio = (p.rotulo.length * 7.7) / 2;
    const sobraDir = w - borda - (p.x + meio * e);
    const sobraEsq = (p.x - meio * e) - borda;
    let x = 0;
    if (sobraDir < 0) x = sobraDir / e;
    else if (sobraEsq < 0) x = -sobraEsq / e;
    return { x, a: 'middle' };
  }

  tocarPonto(p: PontoMapa) {
    if (this.andando()) return;
    this.aviso.set('');
    if (p.estado === 'trancada') { this.selecionado.set(p); return; }
    this.selecionado.set(null);
    this.andarAte(p.indice, () => this.selecionado.set(p));
  }

  /** Teclado: setas andam pro ponto vizinho (padrão de mapa de jogo) */
  teclaMapa(e: KeyboardEvent) {
    const pontos = this.mapa().pontos;
    if ((e.key === 'Enter' || e.key === ' ') && !this.andando()) {
      e.preventDefault();
      const aqui = pontos[this.posicao()];
      if (aqui) this.selecionado.set(aqui);
      return;
    }
    const passo = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!passo || this.andando()) return;
    const prox = pontos[this.posicao() + passo];
    if (!prox) return;
    e.preventDefault();
    if (prox.estado !== 'trancada') this.tocarPonto(prox);
  }

  comecarSelecionada() {
    const p = this.selecionado();
    if (!p) return;
    this.selecionado.set(null);
    this.iniciarLicao(p.licao, p.nivel);
  }

  descricaoPonto(p: PontoMapa): string {
    const estado = { feita: 'concluída', atual: 'próxima lição', aberta: 'disponível', trancada: 'trancada' }[p.estado];
    return `Lição ${p.ordem + 1} da trilha ${p.nivel.numNivel}: ${p.licao.titulo}, ${estado}`;
  }

  // ── Iniciar ──────────────────────────────────────────────────────────────
  iniciarLicao(licao: Licao, nivel: Nivel) {
    this.aviso.set('');
    if (!nivel.liberada) {
      this.aviso.set(`A trilha "${nivel.titulo}" abre quando você concluir todas as lições da trilha anterior.`);
      return;
    }
    this.licaoAtiva.set(licao);
    this.reiniciarFila(licao);
    this.acertos.set(0);
    this.resposta.set(null);
    this.feedback.set(null);
    this.certa.set(null);
    this.erroResposta.set('');
    this.resultado.set(null);
    this.erroConclusao.set('');
    this.semVidas.set(false);
    const temAula = (licao.conteudo?.trim().length > 0) || (licao.termos.length > 0);
    this.fase.set(temAula ? 'aula' : 'quiz');
    if (!temAula) this.iniciarQuiz();
  }

  /** Sair pela seta: se já respondeu alguma questão, pergunta antes (o progresso da lição não fica salvo) */
  pedirSaida() {
    const comecou = this.fase() === 'quiz' && !this.semVidas() && (this.questaoIndex() > 0 || this.feedback() !== null);
    if (comecou) this.confirmarSaida.set(true); else this.sairLicao();
  }

  sairLicao() {
    this.confirmarSaida.set(false);
    this.licaoAtiva.set(null);
    this.semVidas.set(false);
    this.rolarAtePersonagem();
  }


  iniciarQuiz() {
    // Sem vidas não começa: mostra o aviso com o tempo da recarga e a opção de comprar
    this.semVidas.set(this.estadoVidas() !== null && this.vidas() <= 0);
    const l = this.licaoAtiva();
    if (l) this.reiniciarFila(l);
    this.acertos.set(0);
    this.resposta.set(null);
    this.feedback.set(null);
    this.certa.set(null);
    this.erroResposta.set('');
    this.fase.set('quiz');
  }

  // ── Quiz ──────────────────────────────────────────────────────────────────
  private reiniciarFila(licao: Licao) {
    this.fila.set(licao.questoes.map((_, i) => i));
    this.questaoIndex.set(0);
    this.ordemAlt.set([0, 1, 2, 3]);
    this.explicacao.set(null);
    this.explicacaoCerta.set(null);
    this.prepararTipo(false);
  }

  /** Zera o que é de cada tipo de questão. Na revisão (e sempre no ordenar) os itens vêm embaralhados. */
  private prepararTipo(revisao: boolean) {
    const q = this.questaoAtual();
    const n = q && q.tipo !== 'escolha' ? q.alternativas.length : 0;
    const base = Array.from({ length: n }, (_, i) => i);
    let ordem = base;
    if (q?.tipo === 'ordenar' || (q?.tipo === 'golpe' && revisao)) {
      // Embaralha até sair diferente da ordem do arquivo (a do arquivo pode ser justo a certa)
      for (let t = 0; t < 10 && n > 1 && ordem.every((x, i) => x === base[i]); t++) ordem = this.embaralhar(n);
    }
    this.ordemItens.set(ordem);
    this.golpeResp.set(Array(n).fill(null));
    this.valorDigitado.set('');
    this.itensConferidos.set(null);
    this.valorCerto.set(null);
    this.arrastando.set(null);
  }

  // ── Golpe ou não? ──
  classificar(original: number, v: 'G' | 'S') {
    if (this.feedback() !== null || this.conferindo()) return;
    this.golpeResp.update(r => r.map((x, i) => i === original ? v : x));
  }

  /** Resultado de uma mensagem depois de conferir (no índice original) */
  itemGolpe(original: number): ItemConferido | undefined {
    return this.itensConferidos()?.find(it => it.letra === LETRAS[original]);
  }

  // ── Ordenar ──
  mover(pos: number, passo: number) {
    if (this.feedback() !== null || this.conferindo()) return;
    const destino = pos + passo;
    const ordem = [...this.ordemItens()];
    if (destino < 0 || destino >= ordem.length) return;
    [ordem[pos], ordem[destino]] = [ordem[destino], ordem[pos]];
    this.ordemItens.set(ordem);
    // Mantém o foco no item que andou (teclado e leitor de tela)
    setTimeout(() => document.getElementById(`ordenar-${destino}-${passo < 0 ? 'sobe' : 'desce'}`)?.focus());
  }

  // Arrastar com o mouse (no celular, as setas fazem o mesmo)
  comecarArrastar(pos: number) { if (this.feedback() === null) this.arrastando.set(pos); }
  soltarEm(pos: number) {
    const de = this.arrastando();
    this.arrastando.set(null);
    if (de === null || de === pos || this.feedback() !== null) return;
    const ordem = [...this.ordemItens()];
    const [item] = ordem.splice(de, 1);
    ordem.splice(pos, 0, item);
    this.ordemItens.set(ordem);
  }

  /** "575" com prefixo "R$" vira "R$ 575"; "1210.5" vira "R$ 1.210,50" */
  formatarValor(v: string | null): string {
    const d = this.questaoAtual()?.dados ?? {};
    const n = Number(v);
    const num = v === null ? '' : isNaN(n) ? v
      : n.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
    return [d.prefixo, num, d.sufixo].filter(Boolean).join(' ');
  }

  textoItem(letra: string): string {
    return this.questaoAtual()?.alternativas[LETRAS.indexOf(letra)] ?? '';
  }

  /** Monta a resposta no formato que o back espera */
  private respostaDoTipo(q: Questao): string {
    switch (q.tipo) {
      case 'golpe':    return this.golpeResp().join('');
      case 'ordenar':  return this.ordemItens().map(i => LETRAS[i]).join('');
      case 'calcular': return this.valorDigitado().trim();
      default:         return LETRAS[this.original(this.resposta()!)];
    }
  }

  /** i é a posição na tela; volta o índice original da alternativa */
  private original(i: number): number { return this.ordemAlt()[i]; }

  selecionarAlternativa(i: number) {
    if (this.feedback() !== null) return;
    this.resposta.set(i);
  }

  confirmarResposta() {
    const sel = this.resposta();
    const q = this.questaoAtual();
    if (!q || !this.podeConfirmar() || this.conferindo() || this.feedback() !== null) return;
    const escolhida = sel === null ? -1 : this.original(sel);
    // Back antigo ainda mandava o gabarito: confere aqui mesmo (só enquanto o deploy novo do back não sai)
    if (q.tipo === 'escolha' && q.respostaCorreta >= 0) {
      this.mostrarResultado(escolhida === q.respostaCorreta, q.respostaCorreta);
      if (escolhida !== q.respostaCorreta) {
        this.gamificacao.perderVida(this.authService.getJogadorId()).subscribe({
          next: v => { this.estadoVidas.set(v); this.gamificacao.notificarVidas(v); },
          error: () => {}
        });
      }
      return;
    }
    this.conferindo.set(true);
    this.erroResposta.set('');
    this.gamificacao.conferirResposta(this.authService.getJogadorId(), q.idQuestao, this.respostaDoTipo(q), this.emRevisao()).subscribe({
      next: r => {
        this.conferindo.set(false);
        // Errar já gastou 1 vida no back
        if (r.vidas) { this.estadoVidas.set(r.vidas); this.gamificacao.notificarVidas(r.vidas); }
        this.itensConferidos.set(r.itens ?? null);
        if (q.tipo === 'calcular') {
          this.valorCerto.set(r.respostaCorreta);
          this.explicacao.set(r.explicacao ?? null);   // a conta resolvida
          this.explicacaoCerta.set(null);
        } else {
          this.explicacao.set(r.explicacao ?? null);
          this.explicacaoCerta.set(r.correta ? null : this.semIsso(r.explicacaoCorreta));
        }
        this.mostrarResultado(r.correta, LETRAS.indexOf(r.respostaCorreta));
      },
      error: e => {
        this.conferindo.set(false);
        if (e?.status === 409) {
          // Sem vidas: relê as vidas pra mostrar o tempo da recarga e a opção de comprar
          this.gamificacao.vidas(this.authService.getJogadorId()).subscribe({
            next: v => { this.estadoVidas.set(v); this.gamificacao.notificarVidas(v); }, error: () => {}
          });
          this.semVidas.set(true);
          return;
        }
        this.erroResposta.set(e?.error?.erro ?? 'Não deu pra conferir a resposta agora. Tente de novo.');
      }
    });
  }

  /** certa vem no índice original; guarda a posição na tela */
  private mostrarResultado(correta: boolean, certa: number) {
    this.certa.set(this.ordemAlt().indexOf(certa));
    this.feedback.set(correta ? 'correta' : 'incorreta');
    // Acerto só conta na primeira rodada; na revisão é pra fixar o que errou
    if (correta && !this.emRevisao()) this.acertos.update(a => a + 1);
    // Errou: a questão volta no fim da lição
    if (!correta) this.fila.update(f => [...f, f[this.questaoIndex()]]);
  }

  /** A explicação da certa começa com "Isso: ..." (é escrita pra quem acertou); quando errou, tira isso */
  private semIsso(t?: string | null): string | null {
    if (!t) return null;
    const s = t.replace(/^Isso[:,!]?\s*/i, '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  private embaralhar(n = 4): number[] {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  proximaQuestao() {
    // Acabaram as vidas no meio da lição: para aqui
    if (this.feedback() === 'incorreta' && this.estadoVidas() !== null && this.vidas() <= 0) {
      this.semVidas.set(true);
      return;
    }
    const next = this.questaoIndex() + 1;
    const l = this.licaoAtiva();
    if (l && next < this.fila().length) {
      this.questaoIndex.set(next);
      // Na revisão as alternativas mudam de lugar: tem que lembrar o conteúdo, não a letra
      this.ordemAlt.set(next >= l.questoes.length ? this.embaralhar() : [0, 1, 2, 3]);
      this.resposta.set(null);
      this.feedback.set(null);
      this.certa.set(null);
      this.explicacao.set(null);
      this.explicacaoCerta.set(null);
      this.erroResposta.set('');
      this.prepararTipo(next >= l.questoes.length);
    } else {
      this.concluir();
    }
  }

  // ── Vidas ─────────────────────────────────────────────────────────────────
  /** Texto "próxima vida em X minutos" */
  get tempoProximaVida(): string {
    const seg = this.estadoVidas()?.proximaVidaEmSegundos;
    if (seg == null) return '';
    const min = Math.ceil(seg / 60);
    return min <= 1 ? 'menos de 1 minuto' : `${min} minutos`;
  }

  comprarVida() {
    this.erroVidas.set('');
    this.gamificacao.comprarVida(this.authService.getJogadorId()).subscribe({
      next: v => {
        this.estadoVidas.set(v);
        this.gamificacao.notificarVidas(v);
        this.semVidas.set(false);
        this.atualizarMoedas();
        // Se parou depois de um erro, segue pra próxima questão
        if (this.feedback() === 'incorreta') this.proximaQuestao();
      },
      error: e => this.erroVidas.set(e?.error?.erro ?? 'Não deu pra comprar a vida agora.')
    });
  }

  private atualizarMoedas() {
    this.http.get<any>(`${this.apiUrl}/carteiras/${this.authService.getJogadorId()}`).subscribe({
      next: c => this.jogadorService.notificarMoedas(c?.creditosTotais ?? 0),
      error: () => {}
    });
  }

  // ── Concluir ──────────────────────────────────────────────────────────────
  /** O back paga XP e moedas (só na 1ª vez), conta ofensiva, troféus e missões */
  private concluir() {
    const licao = this.licaoAtiva();
    if (!licao) return;
    this.fase.set('concluida');
    this.concluindo.set(true);
    this.erroConclusao.set('');
    const jogadorId = this.authService.getJogadorId();
    this.gamificacao.concluirLicao(jogadorId, licao.idLicao, this.acertos()).subscribe({
      next: r => {
        this.resultado.set(r);
        this.concluindo.set(false);
        // O XP dos troféus entra depois do cálculo: relê o jogador pra barra de nível ficar certa
        this.jogadorService.buscarPorId(jogadorId).subscribe({
          next: j => this.authService.atualizarSessao({ xpPlayer: j.xpPlayer, nivelAtual: j.nivelAtual }),
          error: () => this.authService.atualizarSessao({ xpPlayer: r.xpPlayer, nivelAtual: r.nivelAtual })
        });
        this.atualizarMoedas();
      },
      error: e => {
        this.concluindo.set(false);
        this.erroConclusao.set(e?.error?.erro ?? 'Não foi possível salvar a conclusão. Tente de novo.');
      }
    });
  }

  tentarConcluirDeNovo() { this.concluir(); }

  nomeTrofeu(codigo: string): string {
    return this.nomesTrofeus[codigo] ?? codigo;
  }

  /** Cores da alternativa. Semiótica fixa no app inteiro: azul = escolhida, verde = certa, vermelho = errada */
  // Cores do quiz (mundo álbum): azul céu = escolhida, verde = certa, rosa = errada. Sempre com ✓/✗ junto (não só cor).
  classeAlternativa(i: number): string {
    const fb = this.feedback(), sel = this.resposta(), certa = this.certa();
    if (fb === null) return sel === i ? 'border-fq-tinta bg-fq-ceu font-bold' : 'border-fq-tinta bg-white hover:bg-fq-creme';
    if (i === certa) return 'border-fq-grama-funda bg-[#e3f5cf] font-bold';
    if (fb === 'incorreta' && i === sel) return 'border-fq-rosa-escura bg-[#fbe3e6]';
    return 'border-fq-pontilhado bg-white opacity-60';
  }

  classeLetra(i: number): string {
    const fb = this.feedback(), sel = this.resposta(), certa = this.certa();
    if (fb === null) return sel === i ? 'bg-fq-papel' : 'bg-fq-creme';
    if (i === certa) return 'bg-fq-grama';
    if (fb === 'incorreta' && i === sel) return 'bg-fq-rosa text-white';
    return 'bg-white';
  }

  /** Progresso geral em blocos de pixel: um bloco por lição (até 20; acima disso, 20 blocos proporcionais) */
  blocosProgresso(): boolean[] {
    const total = this.totalLicoes(), feitas = this.totalFeitas();
    if (!total) return [];
    const n = Math.min(total, 20);
    const cheios = Math.round((feitas / total) * n);
    return Array.from({ length: n }, (_, i) => i < cheios);
  }

  /** Resultado honesto: comemoração proporcional aos acertos (não pinta de verde quem errou tudo) */
  get desempenho(): 'otimo' | 'bom' | 'revisar' {
    const total = this.licaoAtiva()?.questoes.length ?? 0;
    if (!total) return 'bom';
    const taxa = this.acertos() / total;
    return taxa === 1 ? 'otimo' : taxa >= 0.5 ? 'bom' : 'revisar';
  }

  // ── Convite pro Simulador no fim da lição: liga o assunto da aula com investir as moedas ganhas ──
  private readonly CONVITES: Record<number, string> = {
    1: 'Cada moeda vale R$ 1,00. No Simulador você vê as suas moedas trabalhando em ativos de verdade.',
    2: 'Sobrou moeda depois das despesas? No Simulador dá pra colocar uma parte pra render e ver quanto cresce.',
    3: 'Antes de gastar num desejo, teste guardar: coloque algumas moedas na renda fixa do Simulador.',
    4: 'Poupar é o primeiro passo. No Simulador você acompanha o dinheiro guardado rendendo dia a dia.',
    5: 'Reserva pede segurança e liquidez: procure a renda fixa no Simulador e compare com as ações.',
    6: 'Reserve uma parte das moedas do seu orçamento pra investir e acompanhe tudo no Simulador.',
    7: 'Os juros também podem trabalhar a seu favor. Veja no Simulador quanto as suas moedas rendem com o tempo.',
    8: 'Os juros compostos aparecem no gráfico do Simulador: quanto mais tempo investido, mais a linha sobe.',
    9: 'No crédito você paga juros; investindo, você recebe. Experimente esse outro lado no Simulador.',
    10: 'Compare no Simulador: a renda fixa sobe devagar e firme, as ações sobem e descem. Qual combina com você?',
    11: 'No Simulador, escolha um ativo pensando no prazo: dinheiro pra logo pede pouco risco.',
    12: 'Monte uma carteira no Simulador com um pouco de cada tipo de ativo e veja como ela se comporta.',
    13: 'No Simulador o dinheiro é de mentira, mas o cuidado é de verdade: ninguém de lá vai pedir PIX pra você.',
    14: 'Dinheiro protegido é dinheiro que pode render. Veja no Simulador quanto as suas moedas crescem com o tempo.',
    15: 'Com os dados seguros, é hora de fazer o dinheiro trabalhar: teste os investimentos no Simulador.',
    16: 'Escolha uma meta e use o Simulador pra ver quanto tempo as suas moedas levam pra chegar lá.',
    17: 'Antes de parcelar, compare: no Simulador você vê quanto aquele dinheiro renderia se ficasse investido.',
    18: 'Planejar é testar antes. Use o Simulador pra montar o seu plano de longo prazo sem risco.',
    19: 'Sair da dívida vem primeiro. No Simulador você vê, sem risco, como o dinheiro que hoje vai pros juros poderia render.',
    20: 'Cada dívida quitada libera dinheiro. Dê uma olhada no Simulador pra ver o que ele pode virar no futuro.',
    21: 'Negociou a dívida? Quando sobrar dinheiro, o Simulador mostra o caminho de fazer ele crescer.',
  };
  get convite(): string {
    return this.CONVITES[this.licaoAtiva()?.idLicao ?? 0]
      ?? 'Coloque em prática: invista as suas moedas no Simulador, sem risco de verdade.';
  }
  irSimulador() {
    this.ultimaFeita = this.licaoAtiva()?.idLicao ?? null;
    this.router.navigate(['/simulador']);
  }

  finalizarEvolucao() {
    this.ultimaFeita = this.licaoAtiva()?.idLicao ?? null;
    this.sairLicao();
    this.carregarDados();   // atualiza lições concluídas e trilhas liberadas
  }

  // ── Mock ──────────────────────────────────────────────────────────────────
  private carregarMockados() {
    this.niveis.set([{
      numNivel: 1, titulo: 'Introdução à Economia Pessoal', liberada: true, concluidas: 0, total: 1,
      licoes: [
        {
          idLicao: 101, titulo: 'O Valor do Dinheiro', concluida: false, recompensaXP: 100, recompensaCredito: 25,
          conteudo: 'Dinheiro é um meio de troca aceito por todos em uma economia. Entender o seu valor é o primeiro passo para gerir bem as finanças pessoais.',
          termos: [
            { id: 1, nome: 'Reserva de Emergência', definicao: 'Valor poupado para cobrir gastos imprevistos, como problemas de saúde ou perda de emprego.', exemplo: 'Poupar 3 a 6 meses de despesas mensais em uma conta separada.', ordem: 0 },
            { id: 2, nome: 'Liquidez', definicao: 'Facilidade com que um ativo pode ser convertido em dinheiro sem perda de valor.', exemplo: 'Dinheiro em conta corrente tem alta liquidez; um imóvel tem baixa liquidez.', ordem: 1 },
            { id: 3, nome: 'Orçamento Pessoal', definicao: 'Plano que organiza receitas e despesas para um período, ajudando a controlar o dinheiro.', exemplo: 'Anotar salário, aluguel, alimentação e separar o restante para poupança.', ordem: 2 }
          ],
          questoes: [{ idQuestao: 1, tipo: 'escolha', dados: {}, enunciado: 'O que representa o conceito de "Reserva de Emergência"?', alternativas: ['Dinheiro para viagens.','Valor poupado para gastos imprevistos.','Limite do cartão de crédito.','Montante na bolsa de valores.'], respostaCorreta: 1 }]
        }
      ]
    }]);
  }
}

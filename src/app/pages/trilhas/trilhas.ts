import { Component, signal, computed, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AuthService } from '../../services/auth.service';
import { JogadorService } from '../../services/jogador.service';
import { environment } from '../../../environments/environment';
import { GamificacaoService, EstadoVidas, ResultadoLicao, TrilhaDoJogador, ProgressoLicao } from '../../services/gamificacao.service';

interface Termo    { id: number; nome: string; definicao: string; exemplo?: string; ordem: number; }
interface Questao  { idQuestao: number; enunciado: string; alternativas: string[]; respostaCorreta: number; }
interface Licao    { idLicao: number; titulo: string; conteudo: string; recompensaXP: number; recompensaCredito: number; concluida: boolean; questoes: Questao[]; termos: Termo[]; }
// liberada/concluidas/total vêm do back (GET /niveis/jogador/{id}): a trilha abre quando a anterior é concluída
interface Nivel    { numNivel: number; titulo: string; liberada: boolean; concluidas: number; total: number; licoes: Licao[]; }

type Fase = 'aula' | 'quiz' | 'concluida';

@Component({
  selector: 'app-trilhas',
  standalone: true,
  imports: [CommonModule, DashboardLayout],
  templateUrl: './trilhas.html',
  styleUrls: ['./trilhas.css']
})
export class Trilhas implements OnInit {
  private http           = inject(HttpClient);
  private authService    = inject(AuthService);
  private jogadorService = inject(JogadorService);
  private gamificacao    = inject(GamificacaoService);
  private apiUrl         = environment.apiUrl;

  niveis         = signal<Nivel[]>([]);
  carregando     = signal(true);
  licaoAtiva     = signal<Licao | null>(null);
  fase           = signal<Fase>('aula');

  // Quiz state
  questaoIndex   = signal(0);
  resposta       = signal<number | null>(null);
  feedback       = signal<'correta' | 'incorreta' | null>(null);
  acertos        = signal(0);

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

  // Aula state
  termoAtivo     = signal<number>(0);

  questaoAtual = computed(() => {
    const l = this.licaoAtiva();
    return l ? l.questoes[this.questaoIndex()] : null;
  });

  progressoLicao = computed(() => {
    const l = this.licaoAtiva();
    return l ? (this.questaoIndex() / l.questoes.length) * 100 : 0;
  });

  ngOnInit() { this.carregarDados(); }

  carregarDados() {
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
          enunciado:       q.enunciado,
          alternativas:    [q.alternativaA, q.alternativaB, q.alternativaC, q.alternativaD].filter(Boolean),
          respostaCorreta: ['A','B','C','D'].indexOf(q.respostaCorreta)
        }))
      }))
    }));
    niveis.sort((a, b) => a.numNivel - b.numNivel);
    this.niveis.set(niveis);
    this.carregando.set(false);
  }

  // ── Iniciar ──────────────────────────────────────────────────────────────
  iniciarLicao(licao: Licao, nivel: Nivel) {
    this.aviso.set('');
    if (!nivel.liberada) {
      this.aviso.set(`A trilha "${nivel.titulo}" abre quando você concluir todas as lições da trilha anterior.`);
      return;
    }
    this.licaoAtiva.set(licao);
    this.questaoIndex.set(0);
    this.acertos.set(0);
    this.resposta.set(null);
    this.feedback.set(null);
    this.resultado.set(null);
    this.erroConclusao.set('');
    this.semVidas.set(false);
    this.termoAtivo.set(0);
    const temAula = (licao.conteudo?.trim().length > 0) || (licao.termos.length > 0);
    this.fase.set(temAula ? 'aula' : 'quiz');
    if (!temAula) this.iniciarQuiz();
  }

  sairLicao() { this.licaoAtiva.set(null); this.semVidas.set(false); }

  // ── Aula ─────────────────────────────────────────────────────────────────
  avancarTermo() {
    const l = this.licaoAtiva();
    if (!l) return;
    if (this.termoAtivo() < l.termos.length - 1) this.termoAtivo.update(v => v + 1);
  }

  recuarTermo() {
    if (this.termoAtivo() > 0) this.termoAtivo.update(v => v - 1);
  }

  iniciarQuiz() {
    // Sem vidas não começa: mostra o aviso com o tempo da recarga e a opção de comprar
    this.semVidas.set(this.estadoVidas() !== null && this.vidas() <= 0);
    this.questaoIndex.set(0);
    this.acertos.set(0);
    this.resposta.set(null);
    this.feedback.set(null);
    this.fase.set('quiz');
  }

  // ── Quiz ──────────────────────────────────────────────────────────────────
  selecionarAlternativa(i: number) {
    if (this.feedback() !== null) return;
    this.resposta.set(i);
  }

  confirmarResposta() {
    const sel = this.resposta();
    if (sel === null) return;
    const q = this.questaoAtual();
    if (sel === q?.respostaCorreta) {
      this.feedback.set('correta');
      this.acertos.update(a => a + 1);
    } else {
      this.feedback.set('incorreta');
      // Errar gasta 1 vida de verdade no back
      this.gamificacao.perderVida(this.authService.getJogadorId()).subscribe({
        next: v => this.estadoVidas.set(v),
        error: () => {}
      });
    }
  }

  proximaQuestao() {
    // Acabaram as vidas no meio da lição: para aqui
    if (this.feedback() === 'incorreta' && this.estadoVidas() !== null && this.vidas() <= 0) {
      this.semVidas.set(true);
      return;
    }
    const next = this.questaoIndex() + 1;
    const l = this.licaoAtiva();
    if (l && next < l.questoes.length) {
      this.questaoIndex.set(next);
      this.resposta.set(null);
      this.feedback.set(null);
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

  finalizarEvolucao() {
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
          conteudo: 'Dinheiro é um meio de troca aceite por todos numa economia. Entender o seu valor é o primeiro passo para gerir bem as finanças pessoais.',
          termos: [
            { id: 1, nome: 'Reserva de Emergência', definicao: 'Valor poupado para cobrir gastos imprevistos, como problemas de saúde ou perda de emprego.', exemplo: 'Poupar 3 a 6 meses de despesas mensais numa conta separada.', ordem: 0 },
            { id: 2, nome: 'Liquidez', definicao: 'Facilidade com que um ativo pode ser convertido em dinheiro sem perda de valor.', exemplo: 'Dinheiro em conta à ordem tem alta liquidez; um imóvel tem baixa liquidez.', ordem: 1 },
            { id: 3, nome: 'Orçamento Pessoal', definicao: 'Plano que organiza receitas e despesas para um período, ajudando a controlar o dinheiro.', exemplo: 'Registar salário, renda, alimentação e separar o restante para poupança.', ordem: 2 }
          ],
          questoes: [{ idQuestao: 1, enunciado: 'O que representa o conceito de "Reserva de Emergência"?', alternativas: ['Dinheiro para viagens.','Valor poupado para gastos imprevistos.','Limite do cartão de crédito.','Montante na bolsa de valores.'], respostaCorreta: 1 }]
        }
      ]
    }]);
  }
}

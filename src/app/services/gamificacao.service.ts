import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// Formatos que o back devolve (conferidos nas rotas em 06/12)

/** GET /niveis/jogador/{id}: cada trilha com o estado dela pro jogador */
export interface TrilhaDoJogador {
  id: number;
  numeroNivel: number;
  titulo: string;
  descricao: string;
  liberada: boolean;          // false = precisa concluir a trilha anterior
  licoesConcluidas: number;
  totalLicoes: number;
}

/** POST /questoes/{id}/conferir */
export interface RespostaConferida {
  correta: boolean;
  respostaCorreta: string;   // letra: "A", "B", "C" ou "D"
  vidas?: EstadoVidas;       // só vem quando errou (a vida já foi descontada)
  explicacao?: string | null;        // por que a alternativa escolhida está certa ou errada
  explicacaoCorreta?: string | null; // por que a certa é a certa
  // Tipos "golpe" e "ordenar": um por item, com a explicação e se o jogador acertou aquele item.
  // golpe: na ordem A, B, C, D, com resposta/certa = "G" (golpe) ou "S" (seguro). ordenar: já na ordem certa.
  itens?: ItemConferido[];
}

export interface ItemConferido {
  letra: string;
  acertou: boolean;
  explicacao?: string | null;
  resposta?: string;  // golpe
  certa?: string;     // golpe
  posicao?: number;   // ordenar
}

/** GET /niveis/mapa/{id}: uma lição do mapa, já com termos e questões */
export interface LicaoDoMapa {
  id: number;
  nivelId: number;
  ordemNoNivel: number;
  titulo: string;
  conteudo: string;
  xpRecompensa: number;
  moedaRecompensa: number;
  concluida: boolean;
  termos: any[];
  questoes: any[];
}

/** GET /niveis/mapa/{id}: trilha com as lições dentro (tudo que o mapa e as aulas precisam numa chamada só) */
export interface TrilhaDoMapa extends TrilhaDoJogador {
  licoes: LicaoDoMapa[];
}

/** GET /progresso/jogador/{id} */
export interface ProgressoLicao {
  id: number;
  jogadorId: number;
  licaoId: number;
  concluida: boolean;
  pontuacao: number | null;
  dataConclusao: string | null;
}

/** GET /jogadores/{id}/vidas (e as rotas /perder e /comprar) */
export interface EstadoVidas {
  vidas: number;
  vidasMax: number;
  precoVida: number;
  proximaVidaEmSegundos: number | null;  // null quando as vidas estão cheias
}

/** POST /progresso/concluir: o que o jogador ganhou ao terminar a lição */
export interface ResultadoLicao {
  primeiraVez: boolean;       // refazer lição não paga XP nem moeda de novo
  xpGanho: number;
  moedasGanhas: number;
  xpPlayer: number;
  nivelAtual: number;
  moedas: number;             // saldo depois de receber
  ofensivaAtual: number;
  trofeusNovos: string[];     // códigos (ex.: "primeira_licao")
  missoesCumpridas: string[]; // títulos
}

/** GET /jogadores/{id}/ofensiva */
export interface Ofensiva {
  ofensivaAtual: number;
  maiorOfensiva: number;
  feitaHoje: boolean;
  diasParaBonus: number;
}

/** GET /missoes/jogador/{id} */
export interface MissaoDoJogador {
  id: number;
  titulo: string;
  descricao: string;
  periodo: 'DIARIA' | 'SEMANAL';
  progresso: number;
  meta: number;
  concluida: boolean;
  xpRecompensa: number;
  moedaRecompensa: number;
}

/** GET /conquistas/catalogo/{id}: todos os troféus, marcando os que o jogador já tem */
export interface TrofeuDoCatalogo {
  codigo: string;
  titulo: string;
  descricao: string;
  icone: string;              // estrela, livro, raio, alvo, moeda, fogo...
  xpRecompensa: number;
  obtido: boolean;
  dataObtida: string | null;
}

/** GET /ranking e /ranking/jogador/{id}: ordenado por patrimônio (moedas livres + valor investido) */
export interface LinhaRanking {
  jogadorId: number;
  nomePlayer: string;
  nivelAtual: number;
  moedas: number;
  investido: number;
  patrimonio: number;
  posicao: number;
  totalJogadores?: number;   // só vem em /ranking/jogador/{id}
}

/** GET /transacoes/{id}: extrato de moedas */
export interface Transacao {
  id: number;
  valor: number;
  tipo: 'GANHO' | 'GASTO' | 'INVESTIMENTO' | 'RESGATE';
  descricao: string;
  data: string;
}

/** Rotas de gamificação do back (trilhas, vidas, conclusão de lição, ofensiva, missões, troféus). */
@Injectable({ providedIn: 'root' })
export class GamificacaoService {
  private http = inject(HttpClient);
  private api = environment.apiUrl;

  // Vidas atuais: quem muda (lição que erra, compra no cabeçalho) avisa aqui e as outras telas acompanham
  private _vidas$ = new BehaviorSubject<EstadoVidas | null>(null);
  readonly vidas$ = this._vidas$.asObservable();
  notificarVidas(v: EstadoVidas | null): void { if (v) this._vidas$.next(v); }

  trilhas(jogadorId: number): Observable<TrilhaDoJogador[]> {
    return this.http.get<TrilhaDoJogador[]>(`${this.api}/niveis/jogador/${jogadorId}`);
  }

  /** Trilhas + lições + termos + questões numa chamada só (antes eram ~50 requisições). */
  mapa(jogadorId: number): Observable<TrilhaDoMapa[]> {
    return this.http.get<TrilhaDoMapa[]>(`${this.api}/niveis/mapa/${jogadorId}`);
  }

  progresso(jogadorId: number): Observable<ProgressoLicao[]> {
    return this.http.get<ProgressoLicao[]>(`${this.api}/progresso/jogador/${jogadorId}`);
  }

  vidas(jogadorId: number): Observable<EstadoVidas> {
    return this.http.get<EstadoVidas>(`${this.api}/jogadores/${jogadorId}/vidas`);
  }

  /**
   * POST /questoes/{id}/conferir: o back confere (o gabarito não vem mais pro navegador). Errar já tira 1 vida lá.
   * revisao = true na rodada do fim da lição em que as erradas voltam: o erro continua contando, acertar só "corrige".
   * resposta: escolha "B"; golpe "GSSG" (uma letra por mensagem, na ordem A a D); ordenar "CADB"; calcular o número digitado.
   */
  conferirResposta(jogadorId: number, questaoId: number, resposta: string, revisao = false): Observable<RespostaConferida> {
    return this.http.post<RespostaConferida>(`${this.api}/questoes/${questaoId}/conferir`, { jogadorId, resposta, revisao });
  }

  perderVida(jogadorId: number): Observable<EstadoVidas> {
    return this.http.post<EstadoVidas>(`${this.api}/jogadores/${jogadorId}/vidas/perder`, {});
  }

  comprarVida(jogadorId: number): Observable<EstadoVidas> {
    return this.http.post<EstadoVidas>(`${this.api}/jogadores/${jogadorId}/vidas/comprar`, {});
  }

  /** pontuacao = número de acertos (todas certas conta pro troféu "sem erros") */
  concluirLicao(jogadorId: number, licaoId: number, pontuacao: number): Observable<ResultadoLicao> {
    return this.http.post<ResultadoLicao>(`${this.api}/progresso/concluir`, { jogadorId, licaoId, pontuacao });
  }

  ofensiva(jogadorId: number): Observable<Ofensiva> {
    return this.http.get<Ofensiva>(`${this.api}/jogadores/${jogadorId}/ofensiva`);
  }

  missoes(jogadorId: number): Observable<MissaoDoJogador[]> {
    return this.http.get<MissaoDoJogador[]>(`${this.api}/missoes/jogador/${jogadorId}`);
  }

  ranking(limite = 20): Observable<LinhaRanking[]> {
    return this.http.get<LinhaRanking[]>(`${this.api}/ranking?limite=${limite}`);
  }

  minhaPosicao(jogadorId: number): Observable<LinhaRanking> {
    return this.http.get<LinhaRanking>(`${this.api}/ranking/jogador/${jogadorId}`);
  }

  extrato(jogadorId: number): Observable<Transacao[]> {
    return this.http.get<Transacao[]>(`${this.api}/transacoes/${jogadorId}`);
  }

  catalogoTrofeus(jogadorId: number): Observable<TrofeuDoCatalogo[]> {
    return this.http.get<TrofeuDoCatalogo[]>(`${this.api}/conquistas/catalogo/${jogadorId}`);
  }
}

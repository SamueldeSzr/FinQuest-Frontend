import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// Formatos que o back devolve nas rotas /simulador (conferidos em 06/12)

export type TipoAtivo = 'ACAO' | 'FII' | 'ETF' | 'CRIPTO' | 'RENDA_FIXA';

/** GET /simulador/ativos: ativos reais, preço atualizado pelo back */
export interface Ativo {
  codigo: string;           // PETR4, HGLG11, BTC, CDB_100_CDI...
  nome: string;
  tipo: TipoAtivo;
  descricao: string;        // texto educativo sobre o tipo de ativo
  precoAtual: number | null;
  variacaoDia: number | null;   // % do último pregão (renda fixa não tem)
  atualizadoEm: string | null;
  disponivel: boolean;      // false = ainda sem preço, não dá pra investir
  logoUrl?: string | null;  // ações/FIIs/ETFs: brapi; cripto: imagem da moeda
}

export type Periodo = '5d' | '1mo' | '3mo';

/** GET /simulador/historico/{codigo}?periodo= : preço de fechamento dia a dia */
export interface Historico {
  codigo: string;
  nome: string;
  tipo: TipoAtivo;
  periodo: Periodo;
  pontos: { data: string; preco: number }[];
  variacaoPeriodo?: number;
}

/** GET /simulador/evolucao/{id}?periodo=&codigo= : quanto a carteira valia em cada dia */
export interface Evolucao {
  periodo: Periodo;
  codigo: string | null;    // null = todos os ativos juntos
  pontos: { data: string; valor: number; investido: number; agora?: boolean }[];
  operacoes: { data: string; codigo: string; tipo: 'INVESTIMENTO' | 'RESGATE'; moedas: number; indice: number }[];
  ganhoPeriodo?: number;    // quanto o mercado mexeu no dinheiro no período (sem contar o que entrou/saiu)
  aviso: string;
}

export interface Posicao {
  codigo: string;
  nome: string;
  tipo: TipoAtivo;
  cotas: number;
  precoAtual: number;
  investido: number;        // moedas que ainda estão aplicadas
  valorAtual: number;       // cotas x preço atual
  lucro: number;
  lucroPercentual: number;
}

/** GET /simulador/carteira/{id} (investir e resgatar devolvem o mesmo + operacao) */
export interface CarteiraInvestimentos {
  moedasLivres: number;
  totalInvestido: number;
  valorAtualInvestido: number;
  lucroTotal: number;
  patrimonio: number;       // moedas livres + valor atual investido
  posicoes: Posicao[];
  aviso: string;
  missoesCumpridas?: string[];
  trofeusNovos?: string[];
}

export interface Questionario {
  perguntas: { numero: number; texto: string; alternativas: string[] }[];
  aviso: string;
}

/** GET /simulador/perfil/{id} e POST /simulador/perfil */
export interface PerfilInvestidor {
  perfil: 'CONSERVADOR' | 'MODERADO' | 'ARROJADO' | null;
  pontos?: number;
  descricao?: string;
  aviso: string;
}

@Injectable({ providedIn: 'root' })
export class SimuladorService {
  private http = inject(HttpClient);
  private api = `${environment.apiUrl}/simulador`;

  historico(codigo: string, periodo: Periodo): Observable<Historico> {
    return this.http.get<Historico>(`${this.api}/historico/${encodeURIComponent(codigo)}`, { params: { periodo } });
  }

  evolucao(jogadorId: number, periodo: Periodo, codigo?: string | null): Observable<Evolucao> {
    const params: Record<string, string> = { periodo };
    if (codigo) params['codigo'] = codigo;
    return this.http.get<Evolucao>(`${this.api}/evolucao/${jogadorId}`, { params });
  }

  ativos(): Observable<Ativo[]> {
    return this.http.get<Ativo[]>(`${this.api}/ativos`);
  }

  carteira(jogadorId: number): Observable<CarteiraInvestimentos> {
    return this.http.get<CarteiraInvestimentos>(`${this.api}/carteira/${jogadorId}`);
  }

  investir(jogadorId: number, codigo: string, moedas: number): Observable<CarteiraInvestimentos> {
    return this.http.post<CarteiraInvestimentos>(`${this.api}/investir`, { jogadorId, codigo, moedas });
  }

  /** moedas vazio = resgata tudo daquele ativo */
  resgatar(jogadorId: number, codigo: string, moedas?: number): Observable<CarteiraInvestimentos> {
    return this.http.post<CarteiraInvestimentos>(`${this.api}/resgatar`, { jogadorId, codigo, moedas });
  }

  questionario(): Observable<Questionario> {
    return this.http.get<Questionario>(`${this.api}/perfil/questionario`);
  }

  perfil(jogadorId: number): Observable<PerfilInvestidor> {
    return this.http.get<PerfilInvestidor>(`${this.api}/perfil/${jogadorId}`);
  }

  /** respostas: número da alternativa escolhida em cada pergunta (1, 2 ou 3) */
  responderPerfil(jogadorId: number, respostas: number[]): Observable<PerfilInvestidor> {
    return this.http.post<PerfilInvestidor>(`${this.api}/perfil`, { jogadorId, respostas });
  }
}

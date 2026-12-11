export type TipoQuestao = 'escolha' | 'golpe' | 'ordenar' | 'calcular';

export interface Questao {
  id: number;
  tipo?: TipoQuestao;   // sem tipo = escolha
  dados?: string | null; // JSON com extras do tipo (rótulos do ordenar, prefixo do calcular)
  enunciado: string;
  alternativaA: string;
  alternativaB: string;
  alternativaC?: string;
  alternativaD?: string;
  respostaCorreta?: string; // não vem mais da API (quem confere é o back)
  licaoId: number;
  xpRecompensa: number;
}

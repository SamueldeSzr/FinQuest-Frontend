import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FundoPaisagem } from '../../components/fundo-paisagem/fundo-paisagem';

// Página pública exigida pelo Google para publicar o login com Google (link da Política de Privacidade).
// Mesmo mundo da entrada: paisagem pixel ao fundo e o texto num cartão de papel.
@Component({
  selector: 'app-privacidade',
  standalone: true,
  imports: [RouterModule, FundoPaisagem],
  template: `
  <app-fundo-paisagem></app-fundo-paisagem>

  <main class="fq relative min-h-[100dvh] flex flex-col items-center text-fq-tinta px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:py-10">
    <article class="w-full max-w-2xl fq-papel p-5 sm:p-8 space-y-5 text-base leading-relaxed" aria-labelledby="titulo-privacidade">

      <div class="flex items-center justify-between gap-3">
        <a routerLink="/" class="min-h-[44px] -ml-2 px-2 flex items-center gap-1.5 text-sm font-bold hover:bg-fq-creme">
          <svg class="w-3.5 h-3.5 rotate-180" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h2v1h1v1h1v1h1v2H6v1H5v1H4v1H2V7h1V6h1V5h1V3H4V2H3V1H2z"/></svg>
          Voltar
        </a>
        <span class="flex items-center gap-2 font-pixel text-2xl font-bold">
          <img src="/pixel/logo.png" alt="" class="w-9 h-9 pixelado">FinQuest
        </span>
      </div>

      <h1 id="titulo-privacidade" class="font-pixel text-3xl sm:text-4xl font-bold leading-tight">Política de Privacidade</h1>
      <p>O FinQuest é um aplicativo educacional de finanças pessoais, desenvolvido como Projeto Integrador
        do curso de Desenvolvimento de Software Multiplataforma da FATEC Cotia.</p>

      <section class="space-y-2">
        <h2 class="font-pixel text-2xl font-bold">Quais dados coletamos</h2>
        <p>Ao criar uma conta, guardamos o seu nome e o seu e-mail. Se você entrar com o Google, recebemos do Google
          apenas o nome e o e-mail da sua conta. Também guardamos o seu progresso no app: lições concluídas,
          XP, nível, moedas virtuais, conquistas, metas que você cadastrar e operações no simulador.</p>
      </section>

      <section class="space-y-2">
        <h2 class="font-pixel text-2xl font-bold">Para que usamos</h2>
        <p>Os dados servem só para o funcionamento do app: identificar você no login, salvar o seu progresso e montar
          o ranking, que mostra apenas o nome e o nível. Não vendemos nem compartilhamos dados com terceiros.</p>
      </section>

      <section class="space-y-2">
        <h2 class="font-pixel text-2xl font-bold">Moedas e simulador</h2>
        <p>As moedas do FinQuest são virtuais e não têm valor em dinheiro. O simulador usa preços reais apenas como
          referência educativa. O FinQuest não recomenda investimentos.</p>
      </section>

      <section class="space-y-2 bg-[#fbe3e6] border-[3px] border-fq-tinta p-4">
        <h2 class="font-pixel text-2xl font-bold">Exclusão dos dados</h2>
        <p>Você pode excluir a sua conta a qualquer momento: no app, abra o menu do seu perfil e escolha
          <b>"Excluir conta"</b>. A conta e todos os dados ligados a ela (progresso, moedas, conquistas, metas e
          investimentos do simulador) são apagados na hora e não podem ser recuperados.</p>
      </section>

      <a routerLink="/" class="fq-botao inline-flex items-center justify-center min-h-[52px] px-6 font-bold">Voltar ao FinQuest</a>
    </article>
  </main>`
})
export class Privacidade {}

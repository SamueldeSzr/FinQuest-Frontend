import { Component, Input } from '@angular/core';

/**
 * Logo do FinQuest = o signo da análise semiótica (IHC, A02).
 * Três signos de Peirce num desenho só:
 *  - ícone: a moeda de R$ (parece dinheiro de verdade)
 *  - índice: as pegadas subindo (alguém passou por aqui, é uma jornada)
 *  - símbolo: a bandeira verde com estrela (convenção de meta cumprida)
 * É o mesmo personagem do mapa de lições, pra marca e jogo falarem a mesma língua.
 * Desde 06/12 é a versão pixel art (public/pixel/logo.png, gerada no Midjourney), igual ao resto do mapa.
 */
@Component({
  selector: 'app-logo-signo',
  standalone: true,
  template: `
    <span class="inline-flex items-center justify-center shrink-0"
          [class]="moldura ? 'rounded-xl bg-slate-900 border border-slate-800' : ''"
          [style.width.px]="tamanho" [style.height.px]="tamanho">
      <img src="/pixel/logo.png" alt="FinQuest" class="pixelado" [style.width.px]="tamanho * 0.92">
    </span>`
})
export class LogoSigno {
  @Input() tamanho = 36;
  /** Caixa escura atrás do logo (login/cadastro). Na moldura pixel art do app vai sem caixa. */
  @Input() moldura = true;
}

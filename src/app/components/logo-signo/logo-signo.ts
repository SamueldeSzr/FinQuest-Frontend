import { Component, Input } from '@angular/core';

/**
 * Logo do FinQuest = o signo da análise semiótica (IHC, A02).
 * Três signos de Peirce num desenho só:
 *  - ícone: a moeda de R$ (parece dinheiro de verdade)
 *  - índice: as pegadas subindo (alguém passou por aqui, é uma jornada)
 *  - símbolo: a bandeira verde com estrela (convenção de meta cumprida)
 * É o mesmo personagem do mapa de lições, pra marca e jogo falarem a mesma língua.
 */
@Component({
  selector: 'app-logo-signo',
  standalone: true,
  template: `
    <svg [attr.width]="tamanho" [attr.height]="tamanho" viewBox="0 0 48 48" role="img" aria-label="FinQuest">
      <rect width="48" height="48" rx="12" fill="#0F172A" stroke="#1e293b"/>
      <circle cx="16" cy="31" r="10" fill="#F5B700"/>
      <circle cx="16" cy="31" r="7.6" fill="none" stroke="#B88400" stroke-width="1.2"/>
      <text x="16" y="34.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="700" fill="#8A6300">R$</text>
      <g fill="#94A3B8">
        <ellipse cx="27.5" cy="27" rx="1.3" ry="2" transform="rotate(35 27.5 27)"/>
        <ellipse cx="30.5" cy="23.5" rx="1.3" ry="2" transform="rotate(35 30.5 23.5)"/>
        <ellipse cx="32" cy="19.5" rx="1.4" ry="2.1" transform="rotate(35 32 19.5)"/>
      </g>
      <rect x="35" y="7" width="1.6" height="15" rx="0.8" fill="#E2E8F0"/>
      <path d="M36.6 7.5 L45 10.5 L36.6 13.5 Z" fill="#10B981"/>
    </svg>`
})
export class LogoSigno {
  @Input() tamanho = 36;
}

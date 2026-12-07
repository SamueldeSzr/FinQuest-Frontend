import { Component } from '@angular/core';

/**
 * Paisagem pixel art de fundo das telas de fora (boas-vindas, login, cadastro):
 * morros, caminho de moedas e a cidade com a casa da moeda e o banco central.
 * Uma versão em pé pro celular e outra deitada pro PC.
 * No céu passam gaivotas pixel em V, batendo as asas (paradas com "reduzir movimento").
 */
@Component({
  selector: 'app-fundo-paisagem',
  standalone: true,
  template: `
    <div class="fixed inset-0 pointer-events-none overflow-hidden bg-fq-ceu" aria-hidden="true">
      <img src="/pixel/login_celular.webp" alt="" class="absolute inset-0 w-full h-full object-cover object-bottom lg:hidden pixelado">
      <img src="/pixel/login_pc.webp" alt="" class="absolute inset-0 w-full h-full object-cover object-bottom hidden lg:block pixelado">
      @for (g of gaivotas; track $index) {
        <div class="gaivota" [style.--top]="g.top" [style.--top-cel]="g.topCel" [style.width.px]="g.largura"
             [style.--dur]="g.dur" [style.--atraso]="g.atraso" [style.--x]="g.x" [style.--bate]="g.bate">
          <svg viewBox="0 0 7 4" shape-rendering="crispEdges" class="w-full h-auto block">
            <path class="asa-cima" fill="#2b1b22" d="M0 0h1v1h-1zM6 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM2 2h1v1h-1zM4 2h1v1h-1zM3 3h1v1h-1z"/>
            <path class="asa-baixo" fill="#2b1b22" d="M0 2h2v1h-2zM5 2h2v1h-2zM2 3h3v1h-3z"/>
          </svg>
        </div>
      }
    </div>`,
  styles: [`
    .gaivota {
      position: absolute; left: 0; top: var(--top-cel);
      animation: gaivota-voa var(--dur) linear infinite;
      animation-delay: var(--atraso);
    }
    /* no celular a placa do nome cobre o alto do céu: lá o bando voa mais baixo */
    @media (min-width: 1024px) { .gaivota { top: var(--top); } }
    @keyframes gaivota-voa {
      0%   { transform: translate(-60px, 0); }
      25%  { transform: translate(25vw, -10px); }
      50%  { transform: translate(50vw, 4px); }
      75%  { transform: translate(75vw, -8px); }
      100% { transform: translate(calc(100vw + 60px), 0); }
    }
    /* bater de asas: dois quadros que se revezam, sem meio-termo (cara de pixel art) */
    .asa-cima { animation: gaivota-cima var(--bate) step-end infinite; }
    .asa-baixo { opacity: 0; animation: gaivota-baixo var(--bate) step-end infinite; }
    @keyframes gaivota-cima { 0% { opacity: 1; } 50% { opacity: 0; } 100% { opacity: 1; } }
    @keyframes gaivota-baixo { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }
    @media (prefers-reduced-motion: reduce) {
      .gaivota { left: var(--x); }
      .asa-cima { opacity: 1 !important; }
      .asa-baixo { opacity: 0 !important; }
    }
  `]
})
export class FundoPaisagem {
  /** Bando solto: alturas, tamanhos e velocidades diferentes, já espalhadas pela tela no primeiro quadro. */
  gaivotas = [
    { top: '9%',  topCel: '32%', largura: 34, dur: '38s', atraso: '-6s',  x: '12%', bate: '0.6s' },
    { top: '12%', topCel: '35%', largura: 26, dur: '38s', atraso: '-7.2s', x: '18%', bate: '0.5s' },
    { top: '6%',  topCel: '29%', largura: 26, dur: '38s', atraso: '-5s',  x: '22%', bate: '0.55s' },
    { top: '18%', topCel: '40%', largura: 30, dur: '52s', atraso: '-30s', x: '62%', bate: '0.65s' },
    { top: '26%', topCel: '45%', largura: 22, dur: '46s', atraso: '-18s', x: '80%', bate: '0.5s' },
  ];
}

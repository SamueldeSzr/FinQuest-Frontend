import { Component, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * Logo do ativo (ações, FIIs e ETFs: brapi; cripto: imagem da moeda).
 * Se a imagem não vier ou falhar, mostra um selo com as letras do código na cor do tipo,
 * pra lista nunca ficar com buraco. Renda fixa ganha um ícone de cofre.
 */
@Component({
  selector: 'app-logo-ativo',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="rounded-xl overflow-hidden shrink-0 flex items-center justify-center font-black"
         [style.width.px]="tamanho" [style.height.px]="tamanho"
         [ngClass]="mostrarImagem() ? 'bg-white' : cor"
         [attr.aria-hidden]="true">
      <img *ngIf="mostrarImagem()" [src]="logoUrl" [alt]="''" class="w-full h-full object-contain p-1"
           loading="lazy" (error)="falhou.set(true)">
      <svg *ngIf="!mostrarImagem() && tipo === 'RENDA_FIXA'" class="w-3/5 h-3/5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18"/><path d="M8 4h8l2 3H6z"/><circle cx="12" cy="15.5" r="1.5"/>
      </svg>
      <span *ngIf="!mostrarImagem() && tipo !== 'RENDA_FIXA'" [style.font-size.px]="tamanho * 0.3">{{ sigla }}</span>
    </div>`
})
export class LogoAtivo {
  @Input() codigo = '';
  @Input() tipo = '';
  @Input() logoUrl: string | null | undefined = null;
  @Input() tamanho = 40;

  falhou = signal(false);
  mostrarImagem() { return !!this.logoUrl && !this.falhou(); }

  get sigla() { return this.codigo.replace(/[^A-Z]/gi, '').slice(0, 4).toUpperCase(); }

  get cor() {
    return ({
      ACAO: 'bg-sky-500/20 text-sky-300',
      FII: 'bg-amber-500/20 text-amber-300',
      ETF: 'bg-violet-500/20 text-violet-300',
      CRIPTO: 'bg-orange-500/20 text-orange-300',
      RENDA_FIXA: 'bg-emerald-500/20 text-emerald-300',
    } as Record<string, string>)[this.tipo] ?? 'bg-slate-700 text-slate-300';
  }
}

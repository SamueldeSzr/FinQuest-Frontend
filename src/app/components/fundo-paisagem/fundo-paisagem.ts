import { Component } from '@angular/core';

/**
 * Paisagem pixel art de fundo das telas de fora (boas-vindas, login, cadastro):
 * morros, caminho de moedas e a cidade com a casa da moeda e o banco central.
 * Uma versão em pé pro celular e outra deitada pro PC.
 */
@Component({
  selector: 'app-fundo-paisagem',
  standalone: true,
  template: `
    <div class="fixed inset-0 pointer-events-none overflow-hidden bg-fq-ceu" aria-hidden="true">
      <img src="/pixel/login_celular.webp" alt="" class="absolute inset-0 w-full h-full object-cover object-bottom lg:hidden pixelado">
      <img src="/pixel/login_pc.webp" alt="" class="absolute inset-0 w-full h-full object-cover object-bottom hidden lg:block pixelado">
    </div>`
})
export class FundoPaisagem {}

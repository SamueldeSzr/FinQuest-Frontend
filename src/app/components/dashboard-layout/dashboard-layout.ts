import { Component, Input, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LogoSigno } from '../logo-signo/logo-signo';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { AuthService, JogadorSessao } from '../../services/auth.service';
import { JogadorService } from '../../services/jogador.service';
import { environment } from '../../../environments/environment';
import { progressoNivel } from '../../utils/nivel';

@Component({
  selector: 'app-dashboard-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, LogoSigno],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.css',
})
export class DashboardLayout implements OnInit, OnDestroy {
  @Input() title = 'Dashboard';
  @Input() subtitle = '';
  /** 'album' = tela já repaginada em pixel art (fundo de grama). As outras seguem escuras até chegar a vez delas. */
  @Input() tema: 'escuro' | 'album' = 'escuro';

  /** Barra de XP em 10 blocos de pixel */
  readonly blocos = Array(10);
  get blocosCheios(): number { return Math.round(this.xpPercentagem / 10); }

  private authService   = inject(AuthService);
  private jogadorService = inject(JogadorService);
  private http          = inject(HttpClient);
  private sub = new Subscription();
  private sanitizer     = inject(DomSanitizer);

  /** Abas da barra de baixo no celular: as 4 telas mais usadas + "Mais" (abre o menu completo) */
  readonly abas: { nome: string; rota: string; icone: SafeHtml }[] = [
    { nome: 'Início',    rota: '/dashboard', icone: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>' },
    { nome: 'Mapa',      rota: '/trilhas',   icone: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>' },
    { nome: 'Objetivos', rota: '/objetivos', icone: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>' },
    { nome: 'Investir',  rota: '/simulador', icone: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>' },
  ].map(a => ({ ...a, icone: this.sanitizer.bypassSecurityTrustHtml(a.icone) }));

  jogador: Partial<JogadorSessao> = { nomePlayer: '', nivelAtual: 1, xpPlayer: 0 };
  moedas          = signal(0);
  sidebarAberta   = signal(false);
  perfilAberto    = signal(false);

  // Curva de nível igual à do back (utils/nivel.ts)
  get xpParaProximoNivel(): number { return progressoNivel(this.jogador.nivelAtual, this.jogador.xpPlayer).proximo; }
  get xpFaltando(): number { return progressoNivel(this.jogador.nivelAtual, this.jogador.xpPlayer).faltam; }
  get xpPercentagem(): number { return progressoNivel(this.jogador.nivelAtual, this.jogador.xpPlayer).percentual; }

  ngOnInit() {
    const sessao = this.authService.getJogadorAtual();
    if (sessao) this.jogador = { ...sessao };

    const id = this.authService.getJogadorId();

    this.sub.add(
      this.jogadorService.buscarPorId(id).subscribe({
        next: d => { if (d) { this.jogador = { ...this.jogador, ...d }; this.authService.atualizarSessao(d); } }
      })
    );

    this.sub.add(
      this.jogadorService.jogador$.subscribe({
        next: d => { if (d) this.jogador = { ...this.jogador, ...d }; }
      })
    );

    this.sub.add(
      this.jogadorService.moedas$.subscribe({
        next: m => { if (m !== null) this.moedas.set(m); }
      })
    );

    // Busca saldo da carteira
    this.http.get<any>(`${environment.apiUrl}/carteiras/${id}`).subscribe({
      next: c => this.moedas.set(c?.creditosTotais ?? 0),
      error: () => {}
    });
  }

  ngOnDestroy() { this.sub.unsubscribe(); }

  logout() { this.authService.logout(); window.location.href = '/login'; }

  // ── Excluir conta ─────────────────────────────────────────────
  // Pede pra digitar EXCLUIR, porque não tem volta: o backend apaga a conta e todo o progresso.
  excluindoConta   = signal(false);
  textoConfirmacao = signal('');
  erroExclusao     = signal('');
  apagando         = signal(false);

  abrirExclusao()  { this.textoConfirmacao.set(''); this.erroExclusao.set(''); this.excluindoConta.set(true); this.fecharPerfil(); }
  fecharExclusao() { if (!this.apagando()) this.excluindoConta.set(false); }

  confirmarExclusao() {
    if (this.textoConfirmacao().trim().toUpperCase() !== 'EXCLUIR') return;
    this.apagando.set(true);
    this.http.delete(`${environment.apiUrl}/jogadores/${this.authService.getJogadorId()}`).subscribe({
      next: () => { this.authService.logout(); window.location.href = '/login'; },
      error: () => { this.apagando.set(false); this.erroExclusao.set('Não foi possível excluir a conta agora. Tente de novo.'); }
    });
  }

  toggleSidebar()  { this.sidebarAberta.update(v => !v); }
  fecharSidebar()  { this.sidebarAberta.set(false); }
  togglePerfil()   { this.perfilAberto.update(v => !v); }
  fecharPerfil()   { this.perfilAberto.set(false); }
}

import { Component, Input, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { LogoSigno } from '../logo-signo/logo-signo';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { AuthService, JogadorSessao } from '../../services/auth.service';
import { JogadorService } from '../../services/jogador.service';
import { GamificacaoService, EstadoVidas } from '../../services/gamificacao.service';
import { AvatarService } from '../../services/avatar.service';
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
  private gamificacao   = inject(GamificacaoService);
  readonly avatar       = inject(AvatarService);
  escolhendoAvatar      = signal(false);
  abrirAvatares()  { this.perfilAberto.set(false); this.escolhendoAvatar.set(true); }
  escolherAvatar(n: number) { this.avatar.escolher(n); this.escolhendoAvatar.set(false); }
  private sub = new Subscription();

  /** Abas da barra de baixo no celular: as 4 telas mais usadas + "Mais" (abre o menu completo) */
  readonly abas: { nome: string; rota: string; icone: string }[] = [
    { nome: 'Início',    rota: '/dashboard', icone: '/pixel/icone_casa.png' },
    { nome: 'Mapa',      rota: '/trilhas',   icone: '/pixel/icone_mapa.png' },
    { nome: 'Objetivos', rota: '/objetivos', icone: '/pixel/icone_alvo.png' },
    { nome: 'Investir',  rota: '/simulador', icone: '/pixel/icone_grafico.png' },
  ];

  jogador: Partial<JogadorSessao> = { nomePlayer: '', nivelAtual: 1, xpPlayer: 0 };
  moedas          = signal(0);
  sidebarAberta   = signal(false);
  perfilAberto    = signal(false);

  // ── Vidas no cabeçalho: dá pra ver e comprar a qualquer hora (antes só aparecia ao zerar no meio da lição) ──
  vidas        = signal<EstadoVidas | null>(null);
  vidasAberto  = signal(false);
  comprando    = signal(false);
  erroCompra   = signal('');
  avisoCompra  = signal('');
  coracoes(): boolean[] {
    const v = this.vidas(); if (!v) return [];
    return Array.from({ length: v.vidasMax }, (_, i) => i < v.vidas);
  }
  get vidasCheias(): boolean { const v = this.vidas(); return !!v && v.vidas >= v.vidasMax; }
  get moedasFaltando(): number { const v = this.vidas(); return v ? Math.max(0, Math.ceil(v.precoVida - this.moedas())) : 0; }
  get tempoProximaVida(): string {
    const seg = this.vidas()?.proximaVidaEmSegundos;
    if (seg == null) return '';
    const min = Math.ceil(seg / 60);
    return min <= 1 ? 'menos de 1 minuto' : `${min} minutos`;
  }

  abrirVidas() {
    this.erroCompra.set(''); this.avisoCompra.set('');
    this.vidasAberto.set(true); this.perfilAberto.set(false);
    // Atualiza na hora de abrir: as vidas recarregam com o tempo
    this.gamificacao.vidas(this.authService.getJogadorId()).subscribe({ next: v => this.gamificacao.notificarVidas(v), error: () => {} });
  }
  fecharVidas() { if (!this.comprando()) this.vidasAberto.set(false); }

  comprarVida() {
    if (this.comprando() || this.vidasCheias || this.moedasFaltando > 0) return;
    this.comprando.set(true); this.erroCompra.set(''); this.avisoCompra.set('');
    const id = this.authService.getJogadorId();
    this.gamificacao.comprarVida(id).subscribe({
      next: v => {
        this.gamificacao.notificarVidas(v);
        this.avisoCompra.set('Pronto! Ganhou 1 vida.');
        this.http.get<any>(`${environment.apiUrl}/carteiras/${id}`).subscribe({
          next: c => this.jogadorService.notificarMoedas(c?.creditosTotais ?? 0), error: () => {}
        });
        this.comprando.set(false);
      },
      error: e => { this.erroCompra.set(e?.error?.erro ?? 'Não deu pra comprar a vida agora. Tente de novo.'); this.comprando.set(false); }
    });
  }

  // Curva de nível igual à do back (utils/nivel.ts)
  get xpParaProximoNivel(): number { return progressoNivel(this.jogador.nivelAtual, this.jogador.xpPlayer).proximo; }
  get xpFaltando(): number { return progressoNivel(this.jogador.nivelAtual, this.jogador.xpPlayer).faltam; }
  get xpPercentagem(): number { return progressoNivel(this.jogador.nivelAtual, this.jogador.xpPlayer).percentual; }

  ngOnInit() {
    const sessao = this.authService.getJogadorAtual();
    if (sessao) this.jogador = { ...sessao };
    this.avatar.sincronizar(sessao?.avatar);

    const id = this.authService.getJogadorId();

    this.sub.add(
      this.jogadorService.buscarPorId(id).subscribe({
        next: d => { if (d) { this.jogador = { ...this.jogador, ...d }; this.authService.atualizarSessao(d); this.avatar.sincronizar((d as { avatar?: number | null }).avatar); } }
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

    this.sub.add(this.gamificacao.vidas$.subscribe(v => { if (v) this.vidas.set(v); }));
    this.gamificacao.vidas(id).subscribe({ next: v => this.gamificacao.notificarVidas(v), error: () => {} });

    // Busca saldo da carteira
    this.http.get<any>(`${environment.apiUrl}/carteiras/${id}`).subscribe({
      next: c => this.moedas.set(c?.creditosTotais ?? 0),
      error: () => {}
    });
  }

  ngOnDestroy() { this.sub.unsubscribe(); }

  logout() { this.authService.logout(); window.location.href = '/'; }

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
      next: () => { this.authService.logout(); window.location.href = '/'; },
      error: () => { this.apagando.set(false); this.erroExclusao.set('Não foi possível excluir a conta agora. Tente de novo.'); }
    });
  }

  toggleSidebar()  { this.sidebarAberta.update(v => !v); }
  fecharSidebar()  { this.sidebarAberta.set(false); }
  // ── Ovo de Páscoa: 10 toques no próprio nível (no perfil) e o cofrinho sai dançando e grita "Auuuu!" ──
  festa = signal(false);
  private toquesNivel = 0;
  private ultimoToque = 0;
  cliqueNivel() {
    const agora = Date.now();
    // toques com mais de 1,5 s de intervalo recomeçam a conta
    this.toquesNivel = agora - this.ultimoToque > 1500 ? 1 : this.toquesNivel + 1;
    this.ultimoToque = agora;
    if (this.toquesNivel < 10) return;
    this.toquesNivel = 0;
    this.perfilAberto.set(false);
    this.festa.set(true);
    this.gritar();
    setTimeout(() => this.festa.set(false), 4000);
  }

  /** O "Auuuu!" agudo: um apito que sobe rápido, segura lá em cima tremendo e desce no fim (Web Audio, sem arquivo) */
  private gritar() {
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx(); const t = ctx.currentTime;
      const voz = ctx.createOscillator(); voz.type = 'sawtooth';
      voz.frequency.setValueAtTime(700, t);
      voz.frequency.exponentialRampToValueAtTime(1900, t + 0.18);   // sobe pro agudo
      voz.frequency.setValueAtTime(1900, t + 1.2);
      voz.frequency.exponentialRampToValueAtTime(1300, t + 1.6);    // cai no fim do "uuu"
      // tremido (vibrato) pra parecer grito e não apito
      const tremor = ctx.createOscillator(); tremor.frequency.value = 7;
      const forca = ctx.createGain(); forca.gain.value = 45;
      tremor.connect(forca); forca.connect(voz.frequency);
      // filtro tira a aspereza do serrote
      const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 4000;
      const volume = ctx.createGain();
      volume.gain.setValueAtTime(0.0001, t);
      volume.gain.exponentialRampToValueAtTime(0.25, t + 0.06);
      volume.gain.setValueAtTime(0.25, t + 1.3);
      volume.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      voz.connect(filtro); filtro.connect(volume); volume.connect(ctx.destination);
      voz.start(t); tremor.start(t); voz.stop(t + 1.75); tremor.stop(t + 1.75);
      voz.onended = () => ctx.close();
    } catch {}
  }

  togglePerfil()   { this.perfilAberto.update(v => !v); this.vidasAberto.set(false); }
  fecharPerfil()   { this.perfilAberto.set(false); }
}

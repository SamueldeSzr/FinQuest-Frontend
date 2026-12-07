import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';

/** Quantos avatares pixel existem (public/pixel/avatar_1.png até avatar_N.png) */
export const TOTAL_AVATARES = 8;

/**
 * Avatar pixel do jogador (troca o dicebear).
 * A escolha fica na conta (PUT /jogadores/{id}/avatar, campo `avatar` 1..8, que volta no login e no ranking)
 * e numa cópia neste navegador; quem nunca escolheu recebe um avatar fixo pelo id.
 */
@Injectable({ providedIn: 'root' })
export class AvatarService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  readonly opcoes = Array.from({ length: TOTAL_AVATARES }, (_, i) => i + 1);

  /** Número do avatar do jogador logado (muda na hora quando ele troca) */
  readonly meu = signal(this.lerMeu());

  url(n: number): string { return `/pixel/avatar_${n}.png`; }

  /** Avatar de qualquer jogador: o que ele escolheu ou, se não escolheu, um fixo pelo id */
  deJogador(id: number | null | undefined, escolhido?: number | null): number {
    if (id != null && id === this.auth.getJogadorAtual()?.id) return this.meu();
    if (escolhido && escolhido >= 1 && escolhido <= TOTAL_AVATARES) return escolhido;
    return ((Math.abs(id ?? 0)) % TOTAL_AVATARES) + 1;
  }

  escolher(n: number): void {
    const id = this.auth.getJogadorAtual()?.id;
    if (!id || n < 1 || n > TOTAL_AVATARES) return;
    localStorage.setItem(this.chave(id), String(n));
    this.meu.set(n);
    // Salva na conta (back) e na sessão guardada, pra valer no próximo carregamento e em outro aparelho
    this.auth.atualizarSessao({ avatar: n });
    this.http.put(`${environment.apiUrl}/jogadores/${id}/avatar`, { avatar: n }).subscribe({ error: () => {} });
  }

  /** Chamado quando a sessão traz o avatar do back: ele vale mais que o guardado no navegador */
  sincronizar(avatarDoBack?: number | null): void {
    const id = this.auth.getJogadorAtual()?.id;
    if (!id) return;
    if (!avatarDoBack || avatarDoBack < 1 || avatarDoBack > TOTAL_AVATARES) {
      // A conta ainda não tem avatar: se a pessoa já tinha escolhido neste navegador, leva a escolha pra conta
      const salvo = Number(localStorage.getItem(this.chave(id)));
      if (salvo >= 1 && salvo <= TOTAL_AVATARES) this.escolher(salvo);
      else this.meu.set(this.lerMeu());
      return;
    }
    this.auth.atualizarSessao({ avatar: avatarDoBack });
    localStorage.setItem(this.chave(id), String(avatarDoBack));
    this.meu.set(avatarDoBack);
  }

  private chave(id: number) { return `fq_avatar_${id}`; }

  private lerMeu(): number {
    const sessao = this.auth.getJogadorAtual() as { id?: number; avatar?: number } | null;
    if (!sessao?.id) return 1;
    if (sessao.avatar && sessao.avatar >= 1 && sessao.avatar <= TOTAL_AVATARES) return sessao.avatar;
    const salvo = Number(localStorage.getItem(this.chave(sessao.id)));
    return salvo >= 1 && salvo <= TOTAL_AVATARES ? salvo : (sessao.id % TOTAL_AVATARES) + 1;
  }
}

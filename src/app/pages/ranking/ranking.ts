import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AuthService } from '../../services/auth.service';
import { GamificacaoService, LinhaRanking } from '../../services/gamificacao.service';
import { AvatarService } from '../../services/avatar.service';

/**
 * Ranking por patrimônio: moedas livres + o que está investido no simulador (valor de hoje).
 * Assim quem estuda (ganha moedas) e quem investe bem sobe.
 */
@Component({
  selector: 'app-ranking',
  standalone: true,
  imports: [CommonModule, RouterModule, DashboardLayout],
  templateUrl: './ranking.html'
})
export class Ranking implements OnInit {
  private gamificacao = inject(GamificacaoService);
  private authService = inject(AuthService);
  readonly avatar = inject(AvatarService);
  /** Avatar de cada linha: o escolhido (quando o back mandar) ou um fixo pelo id */
  avatarDe(l: LinhaRanking): string { return this.avatar.url(this.avatar.deJogador(l.jogadorId, (l as { avatar?: number }).avatar)); }

  meuId = this.authService.getJogadorId();
  top = signal<LinhaRanking[]>([]);
  eu = signal<LinhaRanking | null>(null);
  carregando = signal(true);
  erro = signal('');

  ngOnInit() {
    forkJoin({
      top: this.gamificacao.ranking(20),
      eu: this.gamificacao.minhaPosicao(this.meuId).pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ top, eu }) => { this.top.set(top); this.eu.set(eu); this.carregando.set(false); },
      error: () => { this.erro.set('Não foi possível carregar o ranking agora.'); this.carregando.set(false); }
    });
  }

  /** Os 3 primeiros vão pro pódio; o resto vira lista */
  podio = computed(() => this.top().filter(l => l.posicao <= 3));
  resto = computed(() => this.top().filter(l => l.posicao > 3));

  /** Degrau do pódio: 1º mais alto e dourado, 2º céu, 3º pêssego */
  degrau(posicao: number): string {
    return posicao === 1 ? 'h-28 sm:h-32 bg-fq-moeda' : posicao === 2 ? 'h-20 sm:h-24 bg-fq-ceu' : 'h-14 sm:h-16 bg-fq-pessego';
  }

  /** "Samuel Souza" -> "SS" */
  iniciais(nome: string): string {
    return (nome ?? '?').split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }
}

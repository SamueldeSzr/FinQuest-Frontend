import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AuthService } from '../../services/auth.service';
import { GamificacaoService, LinhaRanking } from '../../services/gamificacao.service';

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

  medalha(posicao: number): string {
    return posicao === 1 ? '🥇' : posicao === 2 ? '🥈' : posicao === 3 ? '🥉' : '';
  }

  /** "Samuel Souza" -> "SS" */
  iniciais(nome: string): string {
    return (nome ?? '?').split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  }
}

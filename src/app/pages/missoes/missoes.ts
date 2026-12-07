import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { HttpClient } from '@angular/common/http';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AuthService } from '../../services/auth.service';
import { GamificacaoService, MissaoDoJogador, Ofensiva, Transacao } from '../../services/gamificacao.service';
import { environment } from '../../../environments/environment';

/** Missões (diárias e semanais), ofensiva e o extrato de tudo que entrou e saiu de moedas. */
@Component({
  selector: 'app-missoes',
  standalone: true,
  imports: [CommonModule, RouterModule, DashboardLayout],
  templateUrl: './missoes.html'
})
export class Missoes implements OnInit {
  private gamificacao = inject(GamificacaoService);
  private authService = inject(AuthService);
  private http = inject(HttpClient);

  missoes = signal<MissaoDoJogador[]>([]);
  ofensiva = signal<Ofensiva | null>(null);
  extrato = signal<Transacao[]>([]);
  saldo = signal<number | null>(null);
  carregando = signal(true);

  diarias = computed(() => this.missoes().filter(m => m.periodo === 'DIARIA'));
  semanais = computed(() => this.missoes().filter(m => m.periodo === 'SEMANAL'));
  // Mais nova primeiro
  extratoOrdenado = computed(() => [...this.extrato()].sort((a, b) => (b.data ?? '').localeCompare(a.data ?? '')));
  totalGanho = computed(() => this.extrato().filter(t => this.entra(t)).reduce((s, t) => s + t.valor, 0));
  totalSaiu = computed(() => this.extrato().filter(t => !this.entra(t)).reduce((s, t) => s + t.valor, 0));

  ngOnInit() {
    const id = this.authService.getJogadorId();
    forkJoin({
      missoes:  this.gamificacao.missoes(id).pipe(catchError(() => of([] as MissaoDoJogador[]))),
      ofensiva: this.gamificacao.ofensiva(id).pipe(catchError(() => of(null))),
      extrato:  this.gamificacao.extrato(id).pipe(catchError(() => of([] as Transacao[]))),
      carteira: this.http.get<any>(`${environment.apiUrl}/carteiras/${id}`).pipe(catchError(() => of(null)))
    }).subscribe(({ missoes, ofensiva, extrato, carteira }) => {
      this.missoes.set(missoes);
      this.ofensiva.set(ofensiva);
      this.extrato.set(extrato);
      this.saldo.set(carteira?.creditosTotais ?? null);
      this.carregando.set(false);
    });
  }

  /** Ganho e resgate entram na carteira; gasto e investimento saem */
  entra(t: Transacao): boolean {
    return t.tipo === 'GANHO' || t.tipo === 'RESGATE';
  }

  rotulo(t: Transacao): string {
    return { GANHO: 'Ganho', GASTO: 'Gasto', INVESTIMENTO: 'Investimento', RESGATE: 'Resgate' }[t.tipo] ?? t.tipo;
  }

  grupos = computed(() => [
    { id: 'hoje', nome: 'Missões de hoje', lista: this.diarias() },
    { id: 'semana', nome: 'Missões da semana', lista: this.semanais() }
  ]);

  feitas(lista: MissaoDoJogador[]): number {
    return lista.filter(m => m.concluida).length;
  }

  /** Barra de missão em blocos: um bloco por unidade da meta (até 10; acima disso, 10 blocos proporcionais) */
  blocosMissao(m: MissaoDoJogador): boolean[] {
    const total = Math.max(1, Math.min(m.meta || 1, 10));
    const cheios = m.concluida ? total : Math.floor((m.progresso / (m.meta || 1)) * total);
    return Array.from({ length: total }, (_, i) => i < cheios);
  }
}

import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AulaPaginas, TermoAula } from '../../components/aula-paginas/aula-paginas';
import { AuthService } from '../../services/auth.service';
import { GamificacaoService, TrilhaDoJogador, ProgressoLicao } from '../../services/gamificacao.service';
import { environment } from '../../../environments/environment';

interface AulaItem { id: number; titulo: string; conteudo: string; termos: TermoAula[]; feita: boolean; secoes: number; }
interface TrilhaAulas { numero: number; titulo: string; liberada: boolean; aulas: AulaItem[]; }

/**
 * Aba Aulas: a "sala de aula" do FinQuest. Lê qualquer aula das trilhas abertas, quantas vezes quiser,
 * antes (ou depois) do quiz. Do fim da aula dá pra ir direto pro quiz daquela lição no mapa.
 */
@Component({
  selector: 'app-aulas',
  standalone: true,
  imports: [CommonModule, RouterModule, DashboardLayout, AulaPaginas],
  templateUrl: './aulas.html'
})
export class Aulas implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private gamificacao = inject(GamificacaoService);
  private router = inject(Router);
  private api = environment.apiUrl;

  carregando = signal(true);
  erro = signal('');
  trilhas = signal<TrilhaAulas[]>([]);
  aberta = signal<AulaItem | null>(null);

  readonly totalFeitas = computed(() => this.trilhas().reduce((n, t) => n + t.aulas.filter(a => a.feita).length, 0));
  readonly totalAulas = computed(() => this.trilhas().reduce((n, t) => n + t.aulas.length, 0));

  ngOnInit() {
    // Tudo numa chamada só (GET /niveis/mapa). Se o back ainda não tiver essa rota, usa o jeito antigo.
    this.gamificacao.mapa(this.auth.getJogadorId()).subscribe({
      next: mapa => {
        this.trilhas.set(mapa
          .map(t => this.trilhaAulas(t, t.licoes, t.liberada, t.licoes.map(l => [l.id, l.termos] as [number, any[]]),
                                     new Set(t.licoes.filter(l => l.concluida).map(l => l.id))))
          .sort((a, b) => a.numero - b.numero));
        this.carregando.set(false);
      },
      error: () => this.carregarLicaoPorLicao()
    });
  }

  private trilhaAulas(n: any, licoes: any[], liberada: boolean, termosPorLicao: [number, any[]][], feitas: Set<number>): TrilhaAulas {
    const termos: Record<number, any[]> = Object.fromEntries(termosPorLicao);
    return {
      numero: n.numeroNivel,
      titulo: n.titulo,
      liberada,
      aulas: licoes.filter((l: any) => l.nivelId === n.id)
        .sort((a: any, b: any) => (a.ordemNoNivel ?? 0) - (b.ordemNoNivel ?? 0))
        .map((l: any) => ({
          id: l.id,
          titulo: l.titulo,
          conteudo: l.conteudo ?? '',
          termos: [...(termos[l.id] ?? [])].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
            .map(t => ({ nome: t.nome, definicao: t.definicao, exemplo: t.exemplo ?? null })),
          feita: feitas.has(l.id),
          secoes: Math.max(1, ((l.conteudo ?? '').match(/^##[ \t]+/gm) ?? []).length),
        }))
    };
  }

  /** Jeito antigo (uma requisição de termos por lição): só como reserva. */
  private carregarLicaoPorLicao() {
    const id = this.auth.getJogadorId();
    forkJoin({
      niveis:  this.http.get<any[]>(`${this.api}/niveis/listar`),
      licoes:  this.http.get<any[]>(`${this.api}/licoes/listar`),
      estado:  this.gamificacao.trilhas(id).pipe(catchError(() => of([] as TrilhaDoJogador[]))),
      feitos:  this.gamificacao.progresso(id).pipe(catchError(() => of([] as ProgressoLicao[]))),
    }).subscribe({
      next: ({ niveis, licoes, estado, feitos }) => {
        const ids = licoes.map((l: any) => l.id);
        const termoReqs: Record<number, any> = {};
        ids.forEach((lid: number) => termoReqs[lid] = this.http.get<any[]>(`${this.api}/termos/licao/${lid}`).pipe(catchError(() => of([]))));
        (ids.length ? forkJoin(termoReqs) : of({})).subscribe((termos: any) => {
          const feitas = new Set(feitos.filter(p => p.concluida).map(p => p.licaoId));
          const porId: Record<number, TrilhaDoJogador> = {};
          estado.forEach(t => porId[t.id] = t);
          this.trilhas.set(niveis
            .map((n: any) => this.trilhaAulas(n, licoes, porId[n.id]?.liberada ?? n.numeroNivel === 1,
                                              Object.entries(termos).map(([k, v]) => [Number(k), v as any[]]), feitas))
            .sort((a: TrilhaAulas, b: TrilhaAulas) => a.numero - b.numero));
          this.carregando.set(false);
        });
      },
      error: () => { this.erro.set('Não deu pra carregar as aulas agora. Tente de novo em instantes.'); this.carregando.set(false); }
    });
  }

  abrir(a: AulaItem) { this.aberta.set(a); window.scrollTo({ top: 0 }); }
  fechar() { this.aberta.set(null); }

  /** Terminou de ler: vai pro mapa já no quiz desta lição (sem repetir a aula) */
  irProQuiz() {
    const a = this.aberta();
    if (a) this.router.navigate(['/trilhas'], { queryParams: { licao: a.id, quiz: 1 } });
  }
}

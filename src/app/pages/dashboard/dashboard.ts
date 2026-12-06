import { Component, signal, computed, ElementRef, ViewChild, AfterViewChecked, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MentorService } from '../../services/mentor.service';
import { JogadorService } from '../../services/jogador.service';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { progressoNivel } from '../../utils/nivel';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  GamificacaoService, EstadoVidas, Ofensiva, MissaoDoJogador, TrofeuDoCatalogo, TrilhaDoJogador, ProgressoLicao
} from '../../services/gamificacao.service';

/** Próxima lição a fazer: a 1ª não concluída da 1ª trilha liberada que ainda tem lição pendente */
interface ProximaLicao { id: number; trilha: string; numeroTrilha: number; titulo: string; conteudo: string; xp: number; moedas: number; }
interface ChatMessage { role: 'user' | 'ai'; text: string; }

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, DashboardLayout],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.css']
})
export class DashboardComponent implements AfterViewChecked, OnInit {
  @ViewChild('chatScroll') private chatScrollContainer!: ElementRef;

  private authService = inject(AuthService);
  private mentorService = inject(MentorService);
  private jogadorService = inject(JogadorService);
  private gamificacao = inject(GamificacaoService);
  private http = inject(HttpClient);

  activeTab = signal<'overview' | 'mentor'>('overview');

  // Tudo vem do back (antes as conquistas e a "próxima lição" eram fixas no código)
  vidas         = signal<EstadoVidas | null>(null);
  ofensiva      = signal<Ofensiva | null>(null);
  missoes       = signal<MissaoDoJogador[]>([]);
  trofeus       = signal<TrofeuDoCatalogo[]>([]);
  proximaLicao  = signal<ProximaLicao | null>(null);
  tudoConcluido = signal(false);
  carregandoPainel = signal(true);

  missoesDiarias  = computed(() => this.missoes().filter(m => m.periodo === 'DIARIA'));
  missoesSemanais = computed(() => this.missoes().filter(m => m.periodo === 'SEMANAL'));
  // Últimos 3 troféus ganhos, do mais novo pro mais antigo
  trofeusRecentes = computed(() => this.trofeus()
    .filter(t => t.obtido)
    .sort((a, b) => (b.dataObtida ?? '').localeCompare(a.dataObtida ?? ''))
    .slice(0, 3));
  totalObtidos = computed(() => this.trofeus().filter(t => t.obtido).length);

  // Dados do jogador (lidos do serviço reativo)
  get jogador() { return this.authService.getJogadorAtual(); }
  // Curva de nível igual à do back (utils/nivel.ts)
  get xpNextLevel() { return progressoNivel(this.jogador?.nivelAtual, this.jogador?.xpPlayer).proximo; }
  get xpFaltando() { return progressoNivel(this.jogador?.nivelAtual, this.jogador?.xpPlayer).faltam; }
  get xpPercentage() { return progressoNivel(this.jogador?.nivelAtual, this.jogador?.xpPlayer).percentual; }

  ngOnInit() {
    const id = this.authService.getJogadorId();
    this.jogadorService.buscarPorId(id).subscribe({
      next: d => { if (d) this.authService.atualizarSessao(d); }
    });
    this.carregarPainel(id);
  }

  private carregarPainel(id: number) {
    const api = environment.apiUrl;
    forkJoin({
      vidas:    this.gamificacao.vidas(id).pipe(catchError(() => of(null))),
      ofensiva: this.gamificacao.ofensiva(id).pipe(catchError(() => of(null))),
      missoes:  this.gamificacao.missoes(id).pipe(catchError(() => of([] as MissaoDoJogador[]))),
      trofeus:  this.gamificacao.catalogoTrofeus(id).pipe(catchError(() => of([] as TrofeuDoCatalogo[]))),
      trilhas:  this.gamificacao.trilhas(id).pipe(catchError(() => of([] as TrilhaDoJogador[]))),
      feitos:   this.gamificacao.progresso(id).pipe(catchError(() => of([] as ProgressoLicao[]))),
      licoes:   this.http.get<any[]>(`${api}/licoes/listar`).pipe(catchError(() => of([] as any[])))
    }).subscribe(({ vidas, ofensiva, missoes, trofeus, trilhas, feitos, licoes }) => {
      this.vidas.set(vidas);
      this.ofensiva.set(ofensiva);
      this.missoes.set(missoes);
      this.trofeus.set(trofeus);
      this.acharProximaLicao(trilhas, feitos, licoes);
      this.carregandoPainel.set(false);
    });
  }

  private acharProximaLicao(trilhas: TrilhaDoJogador[], feitos: ProgressoLicao[], licoes: any[]) {
    const concluidas = new Set(feitos.filter(p => p.concluida).map(p => p.licaoId));
    const ordenadas = [...trilhas].sort((a, b) => a.numeroNivel - b.numeroNivel);
    for (const t of ordenadas) {
      if (!t.liberada) break;
      const pendente = licoes
        .filter(l => l.nivelId === t.id && !concluidas.has(l.id))
        .sort((a, b) => (a.ordemNoNivel ?? 0) - (b.ordemNoNivel ?? 0))[0];
      if (pendente) {
        this.proximaLicao.set({
          id: pendente.id, trilha: t.titulo, numeroTrilha: t.numeroNivel, titulo: pendente.titulo,
          conteudo: pendente.conteudo ?? '', xp: pendente.xpRecompensa ?? 100, moedas: pendente.moedaRecompensa ?? 25
        });
        return;
      }
    }
    this.tudoConcluido.set(ordenadas.length > 0);
  }

  /** "Hoje", "Ontem", "Há 3 dias" */
  quando(data: string | null): string {
    if (!data) return '';
    const dias = Math.floor((Date.now() - new Date(data).getTime()) / 86400000);
    if (dias <= 0) return 'Hoje';
    if (dias === 1) return 'Ontem';
    return `Há ${dias} dias`;
  }

  get tempoProximaVida(): string {
    const seg = this.vidas()?.proximaVidaEmSegundos;
    if (seg == null) return '';
    const min = Math.ceil(seg / 60);
    return min <= 1 ? 'menos de 1 min' : `${min} min`;
  }

  /** Vidas mostradas: as do back (já com recarga); se a rota falhar, as da sessão */
  get qtdVidas(): number { return this.vidas()?.vidas ?? this.jogador?.vidasJogador ?? 0; }
  get maxVidas(): number { return this.vidas()?.vidasMax ?? 5; }

  // ── Mentor IA ──
  chatInput = '';
  chatHistory = signal<ChatMessage[]>([]);
  isTyping = signal(false);

  @ViewChild('chatScroll') set chatScrollRef(el: ElementRef) {
    this.chatScrollContainer = el;
  }

  ngAfterViewChecked() {
    if (this.chatScrollContainer) {
      try { this.chatScrollContainer.nativeElement.scrollTop = this.chatScrollContainer.nativeElement.scrollHeight; } catch {}
    }
  }

  async askMentor() {
    if (!this.chatInput.trim() || this.isTyping()) return;
    const msg = this.chatInput.trim();
    this.chatHistory.update(h => [...h, { role: 'user', text: msg }]);
    this.chatInput = '';
    this.isTyping.set(true);

    const resposta = await this.mentorService.perguntar(msg);
    this.chatHistory.update(h => [...h, { role: 'ai', text: resposta }]);
    this.isTyping.set(false);
  }
}

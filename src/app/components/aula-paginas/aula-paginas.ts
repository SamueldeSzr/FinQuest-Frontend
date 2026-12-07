import { Component, EventEmitter, Input, OnChanges, Output, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TermoAula { nome: string; definicao: string; exemplo?: string | null; }

interface Bloco { tipo: 'texto' | 'lista'; html: string[]; }
interface Peca { id: number; txt: string; usada: boolean; }

/** Desafios que travam a página até serem resolvidos (gerados do próprio texto da aula) */
type Desafio = { feito: boolean; erros: number; sel: number | null; errada: number | null; } & (
  | { tipo: 'encaixe'; pecas: Peca[]; vagas: { id: number; desc: string; ok: boolean }[] }
  | { tipo: 'lacuna'; antes: string; depois: string; resposta: string; opcoes: string[]; escolhida: string | null }
  | { tipo: 'pares'; termos: Peca[]; defs: Peca[]; ok: Set<number> }
  | { tipo: 'montar'; pecas: Peca[]; montadas: string[]; certo: string[] }
);

interface Pagina { titulo: string; blocos: Bloco[]; termos?: TermoAula[]; resumo?: boolean; desafio?: Desafio; }

const SETA = 'M2 0h2v1h1v1h1v1h1v2H6v1H5v1H4v1H2V7h1V6h1V5h1V3H4V2H3V1H2z';

/**
 * Aula em páginas, uma ideia por vez (usada no mapa antes do quiz e na aba Aulas).
 * O conteúdo vem do back como texto com seções "## Título"; cada seção vira uma página.
 * Cada página ganha um desafio jogável, gerado do próprio texto:
 *  - lista "**Nome:** explicação" vira "Encaixe as peças";
 *  - parágrafo com **negrito** vira "Complete a frase";
 *  - os termos viram "Ligue os pares";
 *  - o primeiro item do resumo vira "Monte a frase" (quebra-cabeça).
 * A página só libera o "Próxima" quando o desafio é resolvido. Erro não custa vida, só estrela.
 */
@Component({
  selector: 'app-aula-paginas',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .peca { position: relative; border: 3px solid #452835; background: #fff; font-weight: 700; min-height: 48px;
            padding: .55rem .9rem; text-align: left; line-height: 1.3; box-shadow: 0 4px 0 #452835; cursor: pointer; }
    .peca:hover { background: #fdf3dc; }
    /* encaixe de quebra-cabeça: dente quadrado na direita */
    .peca::after { content: ''; position: absolute; right: -9px; top: 50%; width: 9px; height: 14px; margin-top: -7px;
                   background: inherit; border: 3px solid #452835; border-left: 0; }
    .peca.sel { background: #f6c945; transform: translateY(-3px); box-shadow: 0 7px 0 #452835; }
    .peca.usada { display: none; }
    .peca.errada, .vaga.errada { background: #f2a7a0; animation: treme .35s steps(4) 1; }
    .vaga { border: 3px dashed #452835; min-height: 56px; }
    .vaga.ok, .peca.ok { border-style: solid; background: #b7dd8f; box-shadow: none; cursor: default; }
    .peca.ok::after { display: none; }
    .ganhou { animation: pula .5s steps(5) 1; }
    @keyframes treme { 0%,100% { translate: 0 } 25% { translate: -5px 0 } 75% { translate: 5px 0 } }
    @keyframes pula { 0% { scale: .6 } 60% { scale: 1.15 } 100% { scale: 1 } }
  `],
  template: `
  <section class="fq-papel p-5 lg:p-7" aria-live="polite">
    <!-- progresso: um bloco por página -->
    <div class="flex gap-1 mb-4" role="progressbar" [attr.aria-valuenow]="atual() + 1" aria-valuemin="1" [attr.aria-valuemax]="paginas().length"
         [attr.aria-label]="'Página ' + (atual() + 1) + ' de ' + paginas().length">
      <i *ngFor="let p of paginas(); let i = index" class="flex-1 h-3 border-2 border-fq-tinta"
         [class.bg-fq-grama]="i < atual()" [class.bg-fq-moeda]="i === atual()" [class.bg-white]="i > atual()"></i>
    </div>
    <div class="flex items-center justify-between gap-3 mb-1">
      <p class="text-sm font-bold tabular-nums">{{ titulo }} · página {{ atual() + 1 }} de {{ paginas().length }}</p>
      <p *ngIf="maxEstrelas() > 0" class="shrink-0 flex items-center gap-1 border-2 border-fq-tinta bg-fq-creme px-2 py-0.5 text-sm font-bold tabular-nums"
         [attr.aria-label]="estrelas() + ' estrelas'">
        <svg class="w-4 h-4 text-[#c98a0b]" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M3 0h2v2H3zM0 2h8v1H0zM1 3h6v1H1zM2 4h4v1H2zM1 5h6v1H1zM1 6h2v1H1zM5 6h2v1H5zM0 7h2v1H0zM6 7h2v1H6z"/></svg>
        {{ estrelas() }}
      </p>
    </div>

    <ng-container *ngIf="paginas()[atual()] as p">
      <h3 class="font-pixel text-2xl lg:text-3xl font-bold leading-tight mb-4">{{ p.titulo }}</h3>

      <div [class.bg-fq-creme]="p.resumo" [class.border-[3px]]="p.resumo" [class.border-fq-tinta]="p.resumo" [class.p-4]="p.resumo"
           class="space-y-3 max-w-[65ch]">
        <ng-container *ngFor="let b of p.blocos">
          <p *ngIf="b.tipo === 'texto'" class="text-base lg:text-lg leading-relaxed" [innerHTML]="b.html[0]"></p>
          <ul *ngIf="b.tipo === 'lista'" class="space-y-2">
            <li *ngFor="let item of b.html" class="flex gap-2.5 text-base lg:text-lg leading-relaxed">
              <i class="w-2.5 h-2.5 bg-fq-tinta shrink-0 mt-2.5" aria-hidden="true"></i><span [innerHTML]="item"></span>
            </li>
          </ul>
        </ng-container>
      </div>

      <!-- Palavras da lição -->
      <dl *ngIf="p.termos" class="space-y-3">
        <div *ngFor="let t of p.termos" class="border-[3px] border-fq-tinta bg-white p-4">
          <dt class="font-pixel text-xl font-bold mb-1">{{ t.nome }}</dt>
          <dd class="text-base leading-relaxed">{{ t.definicao }}</dd>
          <dd *ngIf="t.exemplo" class="mt-2 text-sm leading-relaxed bg-fq-creme border-2 border-fq-tinta px-3 py-2"><b>Na vida real:</b> {{ t.exemplo }}</dd>
        </div>
      </dl>

      <!-- Desafio da página -->
      <div *ngIf="p.desafio as d" class="mt-6 border-[3px] border-fq-tinta bg-fq-ceu-fundo/60 p-4 lg:p-5">
        <div class="flex items-center justify-between gap-2 mb-1">
          <p class="font-pixel text-xl font-bold">{{ nomeDesafio(d) }}</p>
          <span *ngIf="d.feito" class="ganhou font-pixel text-lg font-bold">{{ textoEstrelas(d) }}</span>
        </div>
        <p class="text-sm mb-4">{{ dica(d) }}</p>

        <!-- Encaixe as peças: nome -> explicação -->
        <ng-container *ngIf="d.tipo === 'encaixe'">
          <div class="flex flex-wrap gap-3 mb-4 min-h-[48px]">
            <button *ngFor="let pc of d.pecas" type="button" class="peca" draggable="true"
                    [class.sel]="d.sel === pc.id" [class.usada]="pc.usada" [class.errada]="d.errada === pc.id"
                    (click)="escolherPeca(d, pc.id)" (dragstart)="escolherPeca(d, pc.id, true)" [attr.aria-pressed]="d.sel === pc.id">{{ pc.txt }}</button>
          </div>
          <ul class="space-y-2.5">
            <li *ngFor="let v of d.vagas" class="flex flex-col sm:flex-row sm:items-center gap-2">
              <button type="button" class="vaga sm:w-44 shrink-0 px-3 font-bold text-left" [class.ok]="v.ok" [class.errada]="d.errada === -1 - v.id"
                      [disabled]="v.ok" (click)="encaixar(d, v.id)" (dragover)="$event.preventDefault()" (drop)="$event.preventDefault(); encaixar(d, v.id)"
                      [attr.aria-label]="v.ok ? nomeDaVaga(d, v.id) : 'Encaixar aqui: ' + v.desc">
                {{ v.ok ? nomeDaVaga(d, v.id) : '?' }}
              </button>
              <span class="text-base leading-snug">{{ v.desc }}</span>
            </li>
          </ul>
        </ng-container>

        <!-- Complete a frase -->
        <ng-container *ngIf="d.tipo === 'lacuna'">
          <p class="text-base lg:text-lg leading-relaxed mb-4 bg-white border-[3px] border-fq-tinta p-3">
            <span [innerHTML]="d.antes"></span>
            <b class="inline-block min-w-[6ch] px-2 border-b-[3px] border-fq-tinta" [class.bg-fq-grama]="d.feito">{{ d.feito ? d.resposta : '?' }}</b>
            <span [innerHTML]="d.depois"></span>
          </p>
          <div class="flex flex-wrap gap-3">
            <button *ngFor="let o of d.opcoes; let i = index" type="button" class="peca" [class.ok]="d.feito && o === d.resposta"
                    [class.errada]="d.errada === i" [disabled]="d.feito" (click)="responderLacuna(d, o, i)">{{ o }}</button>
          </div>
        </ng-container>

        <!-- Ligue os pares -->
        <div *ngIf="d.tipo === 'pares'" class="grid grid-cols-2 gap-3">
          <div class="space-y-2.5">
            <button *ngFor="let t of d.termos" type="button" class="peca w-full font-pixel text-lg" [class.sel]="d.sel === t.id"
                    [class.ok]="d.ok.has(t.id)" [disabled]="d.ok.has(t.id)" (click)="escolherPeca(d, t.id)" [attr.aria-pressed]="d.sel === t.id">{{ t.txt }}</button>
          </div>
          <div class="space-y-2.5">
            <button *ngFor="let df of d.defs" type="button" class="vaga w-full px-3 py-2 text-sm text-left bg-white" [class.ok]="d.ok.has(df.id)"
                    [class.errada]="d.errada === -1 - df.id" [disabled]="d.ok.has(df.id)" (click)="ligar(d, df.id)">{{ df.txt }}</button>
          </div>
        </div>

        <!-- Monte a frase -->
        <ng-container *ngIf="d.tipo === 'montar'">
          <div class="bg-white border-[3px] border-fq-tinta p-3 mb-4 min-h-[64px] flex flex-wrap gap-2 items-center" aria-label="Frase montada">
            <span *ngFor="let m of d.montadas" class="peca ok !min-h-0 !py-1.5">{{ m }}</span>
            <span *ngIf="!d.feito" class="text-sm opacity-60">{{ d.montadas.length ? '…' : 'Toque nas peças na ordem certa' }}</span>
          </div>
          <div class="flex flex-wrap gap-3">
            <button *ngFor="let pc of d.pecas" type="button" class="peca" [class.usada]="pc.usada" [class.errada]="d.errada === pc.id"
                    (click)="montar(d, pc.id)">{{ pc.txt }}</button>
          </div>
        </ng-container>
      </div>
    </ng-container>

    <!-- Fim da aula: placar -->
    <p *ngIf="ultima() && tudoFeito() && maxEstrelas() > 0" class="ganhou mt-5 border-[3px] border-fq-tinta bg-fq-moeda p-3 font-bold text-center">
      Aula completa! Você fez {{ estrelas() }} de {{ maxEstrelas() }} estrelas.
    </p>

    <div class="flex items-center justify-between gap-3 mt-6">
      <button (click)="voltar()" [disabled]="atual() === 0" aria-label="Página anterior"
              class="shrink-0 min-h-[48px] px-4 flex items-center gap-2 font-bold border-[3px] border-fq-tinta bg-fq-papel hover:bg-fq-creme disabled:opacity-40 disabled:cursor-not-allowed">
        <svg class="w-3.5 h-3.5 rotate-180" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" [attr.d]="seta"/></svg>
        <span class="sr-only sm:not-sr-only">Anterior</span>
      </button>
      <button *ngIf="!ultima()" (click)="avancar()" [disabled]="!liberada()"
              class="fq-botao flex-1 sm:flex-none min-h-[52px] px-5 flex items-center justify-center gap-2 font-bold text-lg leading-tight disabled:opacity-50 disabled:cursor-not-allowed">
        {{ liberada() ? 'Próxima' : 'Resolva o desafio' }}
        <svg class="w-3.5 h-3.5" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" [attr.d]="seta"/></svg>
      </button>
      <button *ngIf="ultima() && textoFim" (click)="terminou.emit()" [disabled]="!liberada()"
              class="fq-botao flex-1 sm:flex-none min-h-[52px] px-5 flex items-center justify-center gap-2 font-bold text-lg leading-tight disabled:opacity-50 disabled:cursor-not-allowed">
        {{ liberada() ? textoFim : 'Resolva o desafio' }}
        <svg class="w-3.5 h-3.5" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" [attr.d]="seta"/></svg>
      </button>
    </div>
  </section>`
})
export class AulaPaginas implements OnChanges {
  @Input() titulo = '';
  @Input() conteudo: string | null | undefined = '';
  @Input() termos: TermoAula[] = [];
  /** Texto do botão da última página (vazio = sem botão) */
  @Input() textoFim = '';
  @Output() terminou = new EventEmitter<void>();

  readonly seta = SETA;
  paginas = signal<Pagina[]>([]);
  atual = signal(0);
  /** Muda a cada jogada, pra recalcular estrelas e liberar páginas (os desafios são objetos mutáveis) */
  private versao = signal(0);

  ultima = computed(() => this.atual() === this.paginas().length - 1);
  liberada = computed(() => { this.versao(); const d = this.paginas()[this.atual()]?.desafio; return !d || d.feito; });
  tudoFeito = computed(() => { this.versao(); return this.paginas().every(p => !p.desafio || p.desafio.feito); });
  maxEstrelas = computed(() => this.paginas().filter(p => p.desafio).length * 3);
  estrelas = computed(() => { this.versao(); return this.paginas().reduce((s, p) => s + (p.desafio?.feito ? this.notaDe(p.desafio) : 0), 0); });

  ngOnChanges() {
    this.paginas.set(this.montarPaginas());
    this.atual.set(0);
  }

  avancar() { if (!this.liberada()) return; this.atual.update(i => Math.min(i + 1, this.paginas().length - 1)); this.subir(); }
  voltar()  { this.atual.update(i => Math.max(i - 1, 0)); this.subir(); }

  /** Volta pro topo da página nova (a aula pode ser comprida no celular) */
  private subir() { document.querySelector('app-aula-paginas')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }

  // ---------- jogadas ----------

  nomeDesafio(d: Desafio) {
    return { encaixe: 'Encaixe as peças', lacuna: 'Complete a frase', pares: 'Ligue os pares', montar: 'Monte a frase' }[d.tipo];
  }
  dica(d: Desafio) {
    if (d.feito) return d.erros ? 'Resolvido! Da próxima, de primeira.' : 'De primeira! Mandou bem.';
    return {
      encaixe: 'Toque numa peça e depois no lugar dela (no computador dá pra arrastar).',
      lacuna: 'Qual palavra completa a frase?',
      pares: 'Toque num termo e depois na explicação dele.',
      montar: 'Toque nas peças na ordem pra montar a frase do resumo.'
    }[d.tipo];
  }
  /** 3 estrelas de primeira, 2 com um ou dois erros, 1 com mais */
  private notaDe(d: Desafio) { return d.erros === 0 ? 3 : d.erros <= 2 ? 2 : 1; }
  textoEstrelas(d: Desafio) { return '★'.repeat(this.notaDe(d)) + '☆'.repeat(3 - this.notaDe(d)); }

  nomeDaVaga(d: Desafio, id: number) { return d.tipo === 'encaixe' ? d.pecas.find(p => p.id === id)?.txt ?? '' : ''; }

  escolherPeca(d: Desafio, id: number, arrastando = false) {
    if (d.feito) return;
    d.sel = arrastando ? id : d.sel === id ? null : id;
    this.mexeu();
  }

  encaixar(d: Desafio, vaga: number) {
    if (d.tipo !== 'encaixe' || d.sel === null || d.feito) return;
    const v = d.vagas.find(x => x.id === vaga)!;
    if (d.sel === vaga) {
      v.ok = true; d.pecas.find(p => p.id === vaga)!.usada = true; d.sel = null;
      this.acertou(d, d.vagas.every(x => x.ok));
    } else this.errou(d, -1 - vaga);
  }

  responderLacuna(d: Desafio, opcao: string, i: number) {
    if (d.tipo !== 'lacuna' || d.feito) return;
    if (opcao === d.resposta) { d.escolhida = opcao; this.acertou(d, true); } else this.errou(d, i);
  }

  ligar(d: Desafio, def: number) {
    if (d.tipo !== 'pares' || d.sel === null || d.feito) return;
    if (d.sel === def) { d.ok.add(def); d.sel = null; this.acertou(d, d.ok.size === d.termos.length); }
    else this.errou(d, -1 - def);
  }

  montar(d: Desafio, id: number) {
    if (d.tipo !== 'montar' || d.feito) return;
    const pc = d.pecas.find(p => p.id === id)!;
    // compara pelo texto: se duas peças forem iguais, qualquer uma serve
    if (pc.txt === d.certo[d.montadas.length]) {
      pc.usada = true; d.montadas.push(pc.txt);
      this.acertou(d, d.montadas.length === d.certo.length);
    } else this.errou(d, id);
  }

  private acertou(d: Desafio, terminou: boolean) {
    if (terminou) { d.feito = true; d.sel = null; this.som(true); }
    else this.som(false);
    this.mexeu();
  }

  private errou(d: Desafio, alvo: number) {
    d.erros++; d.errada = alvo; this.mexeu();
    setTimeout(() => { if (d.errada === alvo) { d.errada = null; this.mexeu(); } }, 400);
  }

  private mexeu() { this.versao.update(v => v + 1); this.paginas.update(p => [...p]); }

  /** Blip curto de acerto e um arpejo ao terminar o desafio (Web Audio, sem arquivo) */
  private audio?: AudioContext;
  private som(fim: boolean) {
    try {
      this.audio ??= new AudioContext();
      const ctx = this.audio, t = ctx.currentTime;
      (fim ? [523, 659, 784] : [660]).forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(0.06, t + i * 0.09); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.12);
        o.connect(g).connect(ctx.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.13);
      });
    } catch { /* sem áudio, sem problema */ }
  }

  // ---------- montagem das páginas ----------

  private montarPaginas(): Pagina[] {
    const texto = (this.conteudo ?? '').replace(/\r/g, '').trim();
    const paginas: Pagina[] = [];
    const brutos: string[] = [];
    if (texto) {
      const partes = texto.split(/^##[ \t]+/m);
      // Texto antes do primeiro "##" (ou conteúdo antigo sem seções) vira "A ideia"
      if (partes[0].trim()) { paginas.push({ titulo: 'A ideia', blocos: this.blocos(partes[0]) }); brutos.push(partes[0]); }
      for (const parte of partes.slice(1)) {
        const [cab, ...resto] = parte.split('\n');
        const titulo = cab.trim();
        paginas.push({ titulo, blocos: this.blocos(resto.join('\n')), resumo: /^resumo/i.test(titulo) });
        brutos.push(resto.join('\n'));
      }
    }
    // Banco de distratores: todo negrito da aula + nomes dos termos
    const negritos = [...texto.matchAll(/\*\*(.+?)\*\*/g)].map(m => this.limpar(m[1]));
    const banco = [...negritos, ...(this.termos ?? []).map(t => t.nome)];

    paginas.forEach((p, i) => {
      p.desafio = p.resumo ? this.desafioMontar(brutos[i]) ?? undefined
        : this.desafioEncaixe(brutos[i]) ?? this.desafioLacuna(brutos[i], banco) ?? undefined;
    });

    if (this.termos?.length) {
      const pag: Pagina = { titulo: 'Palavras da lição', blocos: [], termos: this.termos, desafio: this.desafioPares(this.termos) ?? undefined };
      const iResumo = paginas.findIndex(p => p.resumo);
      if (iResumo >= 0) paginas.splice(iResumo, 0, pag); else paginas.push(pag);
    }
    return paginas.length ? paginas : [{ titulo: this.titulo, blocos: [{ tipo: 'texto', html: ['Esta lição ainda não tem aula escrita.'] }] }];
  }

  private base() { return { feito: false, erros: 0, sel: null, errada: null }; }

  /** "- **Nome:** explicação" (2 a 4 itens) */
  private desafioEncaixe(bruto: string): Desafio | null {
    const itens = [...bruto.matchAll(/^[ \t]*[-*][ \t]+\*\*(.+?)\*\*:?[ \t]*(.+)$/gm)]
      .map(m => ({ nome: this.limpar(m[1]), desc: this.limpar(m[2]) }))
      .filter(x => x.nome && x.desc).slice(0, 4);
    if (itens.length < 2 || new Set(itens.map(x => x.nome.toLowerCase())).size < itens.length) return null;
    return {
      ...this.base(), tipo: 'encaixe',
      pecas: this.embaralhar(itens.map((x, id) => ({ id, txt: x.nome, usada: false }))),
      vagas: itens.map((x, id) => ({ id, desc: x.desc, ok: false }))
    };
  }

  /** Primeira frase de parágrafo com **negrito**: o negrito vira a lacuna */
  private desafioLacuna(bruto: string, banco: string[]): Desafio | null {
    const paragrafos = bruto.split('\n').filter(l => l.trim() && !/^\s*[-*]\s/.test(l)).join(' ');
    const frase = paragrafos.split(/(?<=[.!?])\s+/).find(f => /\*\*(.+?)\*\*/.test(f));
    if (!frase) return null;
    const m = frase.match(/\*\*(.+?)\*\*/)!;
    const resposta = this.limpar(m[1]);
    if (!resposta || resposta.length > 40) return null;
    const vistos = new Set([resposta.toLowerCase()]);
    const distratores = this.embaralhar(banco).filter(b => {
      const k = b.toLowerCase();
      if (!b || b.length > 40 || vistos.has(k)) return false;
      vistos.add(k); return true;
    }).slice(0, 2);
    if (!distratores.length) return null;
    const i = frase.indexOf(m[0]);
    return {
      ...this.base(), tipo: 'lacuna', resposta, escolhida: null,
      antes: this.formatar(frase.slice(0, i)), depois: this.formatar(frase.slice(i + m[0].length)),
      opcoes: this.embaralhar([resposta, ...distratores])
    };
  }

  /** Termo com definição (até 4) */
  private desafioPares(termos: TermoAula[]): Desafio | null {
    const t = termos.slice(0, 4);
    if (t.length < 2) return null;
    return {
      ...this.base(), tipo: 'pares', ok: new Set<number>(),
      termos: this.embaralhar(t.map((x, id) => ({ id, txt: x.nome, usada: false }))),
      defs: this.embaralhar(t.map((x, id) => ({ id, txt: x.definicao, usada: false })))
    };
  }

  /** Primeiro item do resumo quebrado em 3 a 5 peças */
  private desafioMontar(bruto: string): Desafio | null {
    const linha = bruto.split('\n').map(l => l.replace(/^\s*[-*]\s+/, '').trim()).find(l => l.split(/\s+/).length >= 5);
    if (!linha) return null;
    const palavras = this.limpar(linha).split(/\s+/);
    const n = Math.min(5, Math.max(3, Math.round(palavras.length / 3)));
    const tam = Math.ceil(palavras.length / n);
    const certo: string[] = [];
    for (let i = 0; i < palavras.length; i += tam) certo.push(palavras.slice(i, i + tam).join(' '));
    return {
      ...this.base(), tipo: 'montar', montadas: [], certo,
      pecas: this.embaralhar(certo.map((txt, id) => ({ id, txt, usada: false })))
    };
  }

  /** Embaralha garantindo que não fique na ordem original */
  private embaralhar<T>(lista: T[]): T[] {
    const a = [...lista];
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      if (a.length < 2 || a.some((x, i) => x !== lista[i])) break;
    }
    return a;
  }

  private limpar(t: string) { return t.replace(/\*\*/g, '').replace(/:\s*$/, '').trim(); }

  /** Parágrafos e listas "- " com **negrito** (texto escapado antes; nada de HTML vindo de fora) */
  private blocos(texto: string): Bloco[] {
    // Linhas seguidas formam um parágrafo; linha em branco separa; "- " abre/continua uma lista
    const blocos: Bloco[] = [];
    let lista: string[] | null = null;
    let paragrafo: Bloco | null = null;
    for (const linha of texto.split('\n')) {
      const l = linha.trim();
      if (!l) { lista = null; paragrafo = null; continue; }
      const item = l.match(/^[-*][ \t]+(.*)$/);
      if (item) {
        paragrafo = null;
        if (!lista) { lista = []; blocos.push({ tipo: 'lista', html: lista }); }
        lista.push(this.formatar(item[1]));
      } else {
        lista = null;
        if (paragrafo) paragrafo.html[0] += ' ' + this.formatar(l);
        else { paragrafo = { tipo: 'texto', html: [this.formatar(l)] }; blocos.push(paragrafo); }
      }
    }
    return blocos;
  }

  private formatar(t: string): string {
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  }
}

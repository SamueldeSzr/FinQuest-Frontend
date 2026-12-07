import { Component, inject, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardLayout } from '../../components/dashboard-layout/dashboard-layout';
import { AuthService } from '../../services/auth.service';
import { GamificacaoService, TrofeuDoCatalogo } from '../../services/gamificacao.service';

type Cor = 'emerald' | 'purple' | 'yellow' | 'blue' | 'rose' | 'orange';
type Icone = 'estrela' | 'fogo' | 'livro' | 'moeda' | 'escudo' | 'trofeu' | 'raio' | 'alvo';

/** Troféu do back (GET /conquistas/catalogo/{id}) + o visual da tela (cor, ícone e critério) */
export interface ConquistaCatalogo extends TrofeuDoCatalogo {
  iconeCategoria: Icone;
  cor: Cor;
  criterio: string;
}

/**
 * Só o VISUAL de cada troféu, pelo código. A lista, os nomes, o XP e quem já ganhou vêm do back.
 * Troféu novo no back sem entrada aqui aparece com a cor padrão e sem critério escrito.
 */
const VISUAL: Record<string, { cor: Cor; criterio: string }> = {
  primeira_licao:    { cor: 'emerald', criterio: 'Conclua 1 lição' },
  cinco_licoes:      { cor: 'blue',    criterio: 'Conclua 5 lições' },
  dez_licoes:        { cor: 'purple',  criterio: 'Conclua 10 lições' },
  nivel_2:           { cor: 'yellow',  criterio: 'Alcance o nível 2' },
  nivel_5:           { cor: 'orange',  criterio: 'Alcance o nível 5' },
  sem_erros:         { cor: 'emerald', criterio: 'Lição sem erros' },
  serie_3:           { cor: 'rose',    criterio: '3 dias seguidos' },
  serie_7:           { cor: 'orange',  criterio: '7 dias seguidos' },
  xp_500:            { cor: 'yellow',  criterio: 'Acumule 500 XP' },
  xp_1000:           { cor: 'yellow',  criterio: 'Acumule 1000 XP' },
  simulado_1:        { cor: 'blue',    criterio: 'Complete 1 simulado' },
  simulado_perfeito: { cor: 'purple',  criterio: '100% no simulado' },
  primeira_meta:     { cor: 'emerald', criterio: 'Bata uma meta financeira' },
  primeiro_lucro:    { cor: 'yellow',  criterio: 'Tenha lucro no simulador' },
};
const ICONES: Icone[] = ['estrela', 'fogo', 'livro', 'moeda', 'escudo', 'trofeu', 'raio', 'alvo'];

@Component({
  selector: 'app-conquistas',
  standalone: true,
  imports: [CommonModule, DashboardLayout],
  templateUrl: './conquistas.html',
  styleUrls: ['./conquistas.css']
})
export class Conquistas implements OnInit {
  private gamificacao = inject(GamificacaoService);
  private authService = inject(AuthService);

  catalogo = signal<ConquistaCatalogo[]>([]);
  loading = signal(true);
  error = signal('');

  conquistasDesbloqueadas = computed(() => this.catalogo()
    .filter(c => c.obtido)
    .sort((a, b) => (b.dataObtida ?? '').localeCompare(a.dataObtida ?? '')));

  conquistasBloqueadas = computed(() => this.catalogo().filter(c => !c.obtido));

  totalXpConquistado = computed(() =>
    this.conquistasDesbloqueadas().reduce((sum, c) => sum + (c.xpRecompensa ?? 0), 0)
  );

  percentualConcluido = computed(() => {
    const total = this.catalogo().length;
    return total === 0 ? 0 : Math.round((this.conquistasDesbloqueadas().length / total) * 100);
  });

  ngOnInit() {
    const jogadorId = this.authService.getJogadorId();
    this.gamificacao.catalogoTrofeus(jogadorId).subscribe({
      next: (lista) => {
        this.catalogo.set(lista.map(t => ({
          ...t,
          iconeCategoria: (ICONES.includes(t.icone as Icone) ? t.icone : 'estrela') as Icone,
          cor: VISUAL[t.codigo]?.cor ?? 'yellow',
          criterio: VISUAL[t.codigo]?.criterio ?? t.descricao
        })));
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Não foi possível carregar as conquistas agora.');
      }
    });
  }

  formatarData(data: string | null): string {
    if (!data) return '';
    try {
      return new Date(data).toLocaleDateString('pt-BR');
    } catch {
      return data;
    }
  }

  /** Fundo pastel da figurinha (a cor do troféu vira um dos tons do álbum) */
  fundo(cor: Cor): string {
    const mapa: Record<Cor, string> = {
      emerald: 'bg-fq-grama', blue: 'bg-fq-ceu', yellow: 'bg-fq-moeda',
      purple: 'bg-fq-pessego', rose: 'bg-fq-pessego', orange: 'bg-fq-pessego',
    };
    return mapa[cor];
  }

  /** Desenho pixel de cada tipo de troféu (public/pixel) */
  iconePixel(icone: Icone): string {
    const mapa: Record<Icone, string> = {
      estrela: 'icone_estrela', fogo: 'icone_fogo', livro: 'icone_album', moeda: 'icone_moeda',
      escudo: 'icone_cofrinho', trofeu: 'icone_trofeu', raio: 'icone_raio', alvo: 'icone_alvo',
    };
    return '/pixel/' + mapa[icone] + '.png';
  }

  /** Giro leve de figurinha colada à mão */
  giro(i: number): string { return ['-2deg', '1.5deg', '-1deg', '2deg', '-1.5deg', '1deg'][i % 6]; }

  /** Barra do álbum em 10 blocos */
  blocosAlbum = computed(() => {
    const cheios = Math.round(this.percentualConcluido() / 10);
    return Array.from({ length: 10 }, (_, i) => i < cheios);
  });

  // Cada item já traz o próprio visual (antes cruzava pelo título com uma lista fixa)
  catalogoDe(conquista: ConquistaCatalogo): ConquistaCatalogo {
    return conquista;
  }
}

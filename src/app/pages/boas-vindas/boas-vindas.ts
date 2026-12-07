import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { FundoPaisagem } from '../../components/fundo-paisagem/fundo-paisagem';
import { AuthService } from '../../services/auth.service';

/**
 * Porta de entrada: só a paisagem pixel art, o nome e dois botões (criar conta ou entrar).
 * Quem já está logado vai direto pro Início.
 */
@Component({
  selector: 'app-boas-vindas',
  standalone: true,
  imports: [RouterModule, FundoPaisagem],
  templateUrl: './boas-vindas.html'
})
export class BoasVindas implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  ngOnInit() {
    if (this.auth.estaAutenticado()) this.router.navigate(['/dashboard']);
  }
}

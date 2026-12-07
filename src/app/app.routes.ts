import { Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { BoasVindas } from './pages/boas-vindas/boas-vindas';
import { Login } from './pages/login/login';
import { Cadastro } from './pages/cadastro/cadastro';
import { DashboardComponent } from './pages/dashboard/dashboard';
import { Trilhas } from './pages/trilhas/trilhas';
import { Conquistas } from './pages/conquistas/conquistas';
import { Objetivos } from './pages/objetivos/objetivos';
import { Mentor } from './pages/mentor/mentor';
import { Privacidade } from './pages/privacidade/privacidade';
import { Ranking } from './pages/ranking/ranking';
import { Missoes } from './pages/missoes/missoes';
import { Simulador } from './pages/simulador/simulador';
import { Aulas } from './pages/aulas/aulas';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: 'login',     component: Login },
  { path: 'cadastro',  component: Cadastro },
  { path: 'privacidade', component: Privacidade },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'trilhas',   component: Trilhas,            canActivate: [authGuard] },
  { path: 'conquistas',component: Conquistas,         canActivate: [authGuard] },
  { path: 'objetivos', component: Objetivos,          canActivate: [authGuard] },
  { path: 'mentor',    component: Mentor,             canActivate: [authGuard] },
  // O quiz é um só (o da lição, no mapa): o antigo "simulados" tinha outra mecânica e outro resultado (heurística 4).
  // Link velho continua funcionando: cai direto na lição pedida.
  { path: 'simulados/:licaoId', redirectTo: r => inject(Router).createUrlTree(['/trilhas'], { queryParams: { licao: r.params['licaoId'] } }) },
  { path: 'missoes',   component: Missoes,            canActivate: [authGuard] },
  { path: 'aulas',     component: Aulas,              canActivate: [authGuard] },
  { path: 'simulador', component: Simulador,          canActivate: [authGuard] },
  { path: 'ranking',   component: Ranking,            canActivate: [authGuard] },
  // Porta de entrada: só a paisagem e os botões Criar conta / Já tenho conta
  { path: '',          component: BoasVindas, pathMatch: 'full' },
  { path: '**',        redirectTo: '' }
];

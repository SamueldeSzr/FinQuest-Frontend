import { Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { BoasVindas } from './pages/boas-vindas/boas-vindas';
import { Login } from './pages/login/login';
import { authGuard } from './guards/auth.guard';

// Telas de dentro do app carregam só quando abertas (lazy): o primeiro carregamento baixa bem menos JS.
// Boas-vindas e login ficam no pacote inicial porque são a porta de entrada.
export const routes: Routes = [
  { path: 'login',     component: Login },
  { path: 'cadastro',  loadComponent: () => import('./pages/cadastro/cadastro').then(m => m.Cadastro) },
  { path: 'privacidade', loadComponent: () => import('./pages/privacidade/privacidade').then(m => m.Privacidade) },
  { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard').then(m => m.DashboardComponent), canActivate: [authGuard] },
  { path: 'trilhas',   loadComponent: () => import('./pages/trilhas/trilhas').then(m => m.Trilhas),            canActivate: [authGuard] },
  { path: 'conquistas',loadComponent: () => import('./pages/conquistas/conquistas').then(m => m.Conquistas),         canActivate: [authGuard] },
  { path: 'objetivos', loadComponent: () => import('./pages/objetivos/objetivos').then(m => m.Objetivos),          canActivate: [authGuard] },
  { path: 'mentor',    loadComponent: () => import('./pages/mentor/mentor').then(m => m.Mentor),             canActivate: [authGuard] },
  // O quiz é um só (o da lição, no mapa): o antigo "simulados" tinha outra mecânica e outro resultado (heurística 4).
  // Link velho continua funcionando: cai direto na lição pedida.
  { path: 'simulados/:licaoId', redirectTo: r => inject(Router).createUrlTree(['/trilhas'], { queryParams: { licao: r.params['licaoId'] } }) },
  { path: 'missoes',   loadComponent: () => import('./pages/missoes/missoes').then(m => m.Missoes),            canActivate: [authGuard] },
  { path: 'aulas',     loadComponent: () => import('./pages/aulas/aulas').then(m => m.Aulas),              canActivate: [authGuard] },
  { path: 'simulador', loadComponent: () => import('./pages/simulador/simulador').then(m => m.Simulador),          canActivate: [authGuard] },
  { path: 'ranking',   loadComponent: () => import('./pages/ranking/ranking').then(m => m.Ranking),            canActivate: [authGuard] },
  // Porta de entrada: só a paisagem e os botões Criar conta / Já tenho conta
  { path: '',          component: BoasVindas, pathMatch: 'full' },
  { path: '**',        redirectTo: '' }
];

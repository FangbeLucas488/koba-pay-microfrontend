import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, homeRedirectGuard } from '@koba/shared-auth';

import {
  loadConfiguredAdminRoutes,
  loadConfiguredClientRoutes,
} from './routing/remote-area-routes';

export const appRoutes: Routes = [
  { path: '', pathMatch: 'full', canActivate: [homeRedirectGuard], children: [] },
  {
    path: 'login',
    title: 'Connexion',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login').then((module) => module.Login),
  },
  {
    path: 'register',
    title: 'Inscription',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/register/register').then((module) => module.Register),
  },
  {
    path: 'forbidden',
    title: 'Accès refusé',
    loadComponent: () => import('./forbidden/forbidden').then((module) => module.Forbidden),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layouts/client-shell/client-shell').then((m) => m.ClientShell),
    loadChildren: loadConfiguredClientRoutes,
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./layouts/admin-shell/admin-shell').then((m) => m.AdminShell),
    loadChildren: loadConfiguredAdminRoutes,
  },
  { path: '**', redirectTo: '' },
];

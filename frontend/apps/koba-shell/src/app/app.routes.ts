import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard, homeRedirectGuard } from '@koba/shared-auth';

import { remoteOwns } from './routing/remote-matchers';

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
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layouts/client-shell/client-shell').then((m) => m.ClientShell),
    children: [
      {
        // /wallet, /operation, /transfer
        matcher: remoteOwns('wallet', 'operation', 'transfer'),
        loadChildren: () => import('mfe-wallet/Routes').then((m) => m.remoteRoutes),
      },
      {
        // /transactions
        matcher: remoteOwns('transactions'),
        loadChildren: () => import('mfe-transactions/Routes').then((m) => m.remoteRoutes),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./layouts/admin-shell/admin-shell').then((m) => m.AdminShell),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Tableau de bord',
        loadComponent: () =>
          import('./admin/dashboard/admin-dashboard').then((module) => module.AdminDashboard),
      },
      {
        // /admin/users, /admin/users/new, /admin/users/:id, /admin/wallets
        matcher: remoteOwns('users', 'wallets'),
        loadChildren: () => import('mfe-wallet/AdminRoutes').then((m) => m.adminRoutes),
      },
      {
        // /admin/transactions, /admin/transactions/new, /admin/transactions/:id
        matcher: remoteOwns('transactions'),
        loadChildren: () => import('mfe-transactions/AdminRoutes').then((m) => m.adminRoutes),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];

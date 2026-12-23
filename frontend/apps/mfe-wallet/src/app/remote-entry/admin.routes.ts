import { Route } from '@angular/router';
import { remoteProviders } from './remote.providers';
import { RemoteRoot } from './remote-root';

/** Back-office screens of the User Wallet domain: users and wallets. */
export const adminRoutes: Route[] = [
  {
    path: '',
    component: RemoteRoot,
    providers: remoteProviders,
    children: [
    {
      path: 'users',
      title: 'Utilisateurs',
      loadComponent: () => import('../admin/users/admin-users').then((m) => m.AdminUsers),
    },
    {
      path: 'users/new',
      title: 'Nouvel utilisateur',
      loadComponent: () => import('../admin/user-form/admin-user-form').then((m) => m.AdminUserForm),
    },
    {
      path: 'users/:id',
      title: 'Utilisateur',
      loadComponent: () => import('../admin/user-form/admin-user-form').then((m) => m.AdminUserForm),
    },
    {
      path: 'wallets',
      title: 'Portefeuilles',
      loadComponent: () => import('../admin/wallets/admin-wallets').then((m) => m.AdminWallets),
    },
    ],
  },
];

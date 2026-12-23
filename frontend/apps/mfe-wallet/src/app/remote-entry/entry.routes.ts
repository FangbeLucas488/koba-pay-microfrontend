import { Route } from '@angular/router';
import { remoteProviders } from './remote.providers';
import { RemoteRoot } from './remote-root';

/** Client screens of the wallet domain: balance, deposit / withdrawal and money transfer. */
export const remoteRoutes: Route[] = [
  {
    path: '',
    component: RemoteRoot,
    providers: remoteProviders,
    children: [
    {
      path: 'wallet',
      title: 'Portefeuille',
      loadComponent: () => import('../client/my-wallet/my-wallet').then((m) => m.MyWallet),
    },
    {
      path: 'transfer',
      loadComponent: () => import('../client/transfer/transfer').then((m) => m.Transfer),
    },
    {
      path: 'operation',
      title: 'Dépôt / Retrait',
      loadComponent: () => import('../client/operation/operation').then((m) => m.Operation),
    },
    ],
  },
];

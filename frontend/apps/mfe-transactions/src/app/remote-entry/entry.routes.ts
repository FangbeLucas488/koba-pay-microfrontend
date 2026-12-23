import { Route } from '@angular/router';
import { remoteProviders } from './remote.providers';
import { RemoteRoot } from './remote-root';

/** Client screen of the transaction domain: personal history. */
export const remoteRoutes: Route[] = [
  {
    path: '',
    component: RemoteRoot,
    providers: remoteProviders,
    children: [
    {
      path: 'transactions',
      loadComponent: () =>
        import('../client/my-transactions/my-transactions').then((m) => m.MyTransactions),
    },
    ],
  },
];

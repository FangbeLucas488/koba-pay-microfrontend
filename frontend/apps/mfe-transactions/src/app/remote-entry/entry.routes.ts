import { Route } from '@angular/router';

/** Client screen of the transaction domain: personal history. */
export const remoteRoutes: Route[] = [
  {
    path: 'transactions',
    loadComponent: () =>
      import('../client/my-transactions/my-transactions').then((m) => m.MyTransactions),
  },
];

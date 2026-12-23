import { Route } from '@angular/router';
import { remoteProviders } from './remote.providers';
import { RemoteRoot } from './remote-root';

/** Back-office screens of the Transaction Management domain. */
export const adminRoutes: Route[] = [
  {
    path: '',
    component: RemoteRoot,
    providers: remoteProviders,
    children: [
    {
      path: 'transactions',
      title: 'Transactions',
      loadComponent: () =>
        import('../admin/transactions/admin-transactions').then((m) => m.AdminTransactions),
    },
    {
      path: 'transactions/new',
      title: 'Nouvelle transaction',
      loadComponent: () =>
        import('../admin/transaction-form/admin-transaction-form').then(
          (m) => m.AdminTransactionForm,
        ),
    },
    {
      path: 'transactions/:id',
      title: 'Détail de la transaction',
      loadComponent: () =>
        import('../admin/transaction-form/admin-transaction-form').then(
          (m) => m.AdminTransactionForm,
        ),
    },
    ],
  },
];

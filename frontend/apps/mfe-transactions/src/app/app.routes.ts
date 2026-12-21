import { Route } from '@angular/router';

import { adminRoutes } from './remote-entry/admin.routes';
import { remoteRoutes } from './remote-entry/entry.routes';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: 'transactions' },
  { path: 'admin', children: adminRoutes },
  { path: '', children: remoteRoutes },
];

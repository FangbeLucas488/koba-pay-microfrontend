import { inject } from '@angular/core';
import { Route } from '@angular/router';
import { AppConfigService } from '@koba/shared-auth';
import { AuthRequired } from '@koba/shared-ui';

/**
 * Routes of the remote opened on its own, outside koba-shell. There is no session there, so every URL is
 * blocked. The shell never loads this file: it imports the routes exposed in `remote-entry/`.
 */
export const appRoutes: Route[] = [
  {
    path: '**',
    title: 'Authentification requise',
    component: AuthRequired,
    resolve: { shellUrl: () => inject(AppConfigService).shellUrl },
  },
];

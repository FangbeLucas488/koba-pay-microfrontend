import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import {
  ApplicationConfig,
  inject,
  LOCALE_ID,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { AppConfigService } from '@koba/shared-auth';

import { appRoutes } from './app.routes';

registerLocaleData(localeFr);

/**
 * Used only when the remote runs standalone (layout work). There is no shell to publish a session then:
 * the screens that need a signed-in user are tested through koba-shell.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => inject(AppConfigService).load()),
    provideRouter(appRoutes, withComponentInputBinding()),
    { provide: LOCALE_ID, useValue: 'fr' },
  ],
};

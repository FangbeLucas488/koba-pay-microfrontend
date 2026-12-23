import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { provideKobaAuth } from './session/provide-koba-auth';

import { appRoutes } from './app.routes';
import { AppTitleStrategy } from './routing/app-title-strategy';

// French locale drives date formatting (e.g. "12 oct. 2026").
registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Single Keycloak session for the whole application: the remotes loaded by the shell reuse it.
    provideKobaAuth(),
    provideRouter(
      appRoutes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'top' }),
    ),
    { provide: LOCALE_ID, useValue: 'fr' },
    { provide: TitleStrategy, useClass: AppTitleStrategy },
  ],
};

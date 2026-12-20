import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';

import { AppConfigService } from '../config/app-config.service';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { baseUrlInterceptor } from './base-url.interceptor';

/**
 * Wires the shared session into an application: backend URL resolution, `Authorization: Bearer <jwt>` on every
 * request sent to the gateway, and the restoration of a stored session at startup.
 *
 * koba-shell registers it once. The remotes loaded by the shell reuse the shell's injector (and therefore its
 * session); they only call it when they run standalone, for development.
 */
export function provideKobaAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAppInitializer(async () => {
      const config = inject(AppConfigService);
      const authService = inject(AuthService);
      await config.load();
      // Not awaited: renewing an expired token must never delay the first screen.
      authService.initialize();
    }),
    // Order matters: the base URL is resolved first, then the auth header is attached.
    provideHttpClient(withInterceptors([baseUrlInterceptor, authInterceptor])),
  ]);
}

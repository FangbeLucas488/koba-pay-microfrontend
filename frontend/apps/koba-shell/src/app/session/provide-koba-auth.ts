import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { registerRemotes } from '@module-federation/enhanced/runtime';

import { AppConfigService, baseUrlInterceptor, RemoteAppConfig, SESSION_GATE } from '@koba/shared-auth';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';

/**
 * Wires the shared session into an application: backend URL resolution, `Authorization: Bearer <jwt>` on every
 * request sent to the gateway, and the restoration of a stored session at startup.
 *
 * Only koba-shell registers it. The remotes never see this service: they receive the JWT through the event bus.
 */
export function provideKobaAuth(): EnvironmentProviders {
  return makeEnvironmentProviders([
    // The route guards of shared-auth read the session through this contract.
    { provide: SESSION_GATE, useExisting: AuthService },
    provideAppInitializer(async () => {
      const config = inject(AppConfigService);
      const authService = inject(AuthService);
      await config.load({ requireRemotes: true });
      registerRemotes(
        config.remotes.map((remote: RemoteAppConfig) => ({
          name: remote.entryGlobalName,
          alias: remote.name,
          entry: remote.entry,
          type: 'module',
        })),
      );
      // Not awaited: renewing an expired token must never delay the first screen.
      authService.initialize();
    }),
    // Order matters: the base URL is resolved first, then the auth header is attached.
    provideHttpClient(withInterceptors([baseUrlInterceptor, authInterceptor])),
  ]);
}

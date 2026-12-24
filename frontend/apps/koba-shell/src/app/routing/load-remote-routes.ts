import { Routes } from '@angular/router';

import { RemoteUnavailable } from '../remote-unavailable/remote-unavailable';

/**
 * Lazy loads the routes of a micro front-end. When its server cannot be reached, the URLs it owns show a
 * fallback screen instead of breaking the navigation.
 */
export function loadRemoteRoutes(load: () => Promise<Routes>, featureName: string): () => Promise<Routes> {
  return () =>
    load().catch((error: unknown) => {
      console.error(`Micro front-end unavailable: ${featureName}`, error);
      return [{ path: '**', title: featureName, component: RemoteUnavailable, data: { featureName } }];
    });
}

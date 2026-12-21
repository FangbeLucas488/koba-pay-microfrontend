import type { ModuleFederationConfig } from '@nx/module-federation';

import { kobaShared } from '../../module-federation.shared';

const config: ModuleFederationConfig = {
  name: 'mfe-transactions',
  exposes: {
    // Client screens, mounted by koba-shell under the client layout.
    './Routes': 'apps/mfe-transactions/src/app/remote-entry/entry.routes.ts',
    // Back-office screens, mounted by koba-shell under the admin layout.
    './AdminRoutes': 'apps/mfe-transactions/src/app/remote-entry/admin.routes.ts',
  },
  shared: kobaShared,
};

/**
 * Nx requires a default export of the config to allow correct resolution of the module federation graph.
 **/
export default config;

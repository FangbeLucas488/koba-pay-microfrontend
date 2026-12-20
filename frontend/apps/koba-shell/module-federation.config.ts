import type { ModuleFederationConfig } from '@nx/module-federation';

import { kobaShared } from '../../module-federation.shared';

const config: ModuleFederationConfig = {
  name: 'koba-shell',
  // Nx project names: mfe-wallet (port 4201) and mfe-transactions (port 4202).
  remotes: ['mfe-wallet', 'mfe-transactions'],
  shared: kobaShared,
};

/**
 * Nx requires a default export of the config to allow correct resolution of the module federation graph.
 **/
export default config;

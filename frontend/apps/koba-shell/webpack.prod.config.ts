import { withModuleFederation } from '@nx/module-federation/angular';
import config from './module-federation.config';

/**
 * DTS Plugin is disabled in Nx Workspaces as Nx already provides Typing support for Module Federation
 * The DTS Plugin can be enabled by setting dts: true
 * Learn more about the DTS Plugin here: https://module-federation.io/configure/dts.html
 */
export default withModuleFederation(
  {
    ...config,
    /*
     * URLs (as seen by the BROWSER) where the remotes are deployed. Baked at build time: pass them as Docker build
     * args (REMOTE_WALLET_URL / REMOTE_TRANSACTIONS_URL). Defaults match docker-compose on localhost.
     */
    remotes: [
      ['mfe-wallet', process.env['REMOTE_WALLET_URL'] ?? 'http://localhost:4201/'],
      ['mfe-transactions', process.env['REMOTE_TRANSACTIONS_URL'] ?? 'http://localhost:4202/'],
    ],
  },
  { dts: false },
);

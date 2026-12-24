const { ModuleFederationPlugin } = require('@module-federation/enhanced/webpack');

const { dependencies } = require('./package.json');

/** Packages that must exist once in the page. A trailing slash also covers their sub-entries. */
const SHARED_PACKAGES = ['@angular/core', '@angular/common', '@angular/router', '@angular/forms', '@angular/platform-browser', 'rxjs', '@koba/shared-auth', '@koba/shared-ui'];

const shared = Object.fromEntries(
  SHARED_PACKAGES.flatMap((name) => {
    const isLocal = name.startsWith('@koba/');
    const options = { singleton: true, requiredVersion: isLocal ? false : dependencies[name] };
    return isLocal ? [[name, options]] : [[name, options], [`${name}/`, options]];
  }),
);

/** URL of a remote as seen by the BROWSER, read at build time. */
const remoteUrl = (variable, fallback) => `${(process.env[variable] ?? fallback).replace(/\/+$/, '')}/`;

module.exports = {
  output: { publicPath: '/', uniqueName: 'koba_shell', scriptType: 'module', environment: { dynamicImport: true, module: true, asyncFunction: true } },
  experiments: { outputModule: true },
  optimization: { runtimeChunk: false },
  // The shared libraries are linked sources that change without a version bump: never cache them as immutable.
  snapshot: { managedPaths: [/^(.+?[\\/]node_modules[\\/](?!@koba[\\/])(@[^\\/]+[\\/])?[^\\/]+)[\\/]/] },
  plugins: [
    new ModuleFederationPlugin({
      name: 'koba_shell',
      remoteType: 'import',
      // Download a remote only when one of its routes is visited: a stopped remote never blocks the startup.
      shareStrategy: 'loaded-first',
      remotes: {
        'mfe-wallet': `${remoteUrl('REMOTE_WALLET_URL', 'http://localhost:4201/')}remoteEntry.mjs`,
        'mfe-transactions': `${remoteUrl('REMOTE_TRANSACTIONS_URL', 'http://localhost:4202/')}remoteEntry.mjs`,
      },
      shared,
      dts: false,
    }),
  ],
};

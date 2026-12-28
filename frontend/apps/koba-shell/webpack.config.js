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
      // Runtime config registers remotes; routes download them only when visited.
      shareStrategy: 'loaded-first',
      shared,
      dts: false,
    }),
  ],
};

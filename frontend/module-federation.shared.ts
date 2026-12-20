import type { ModuleFederationConfig } from '@nx/module-federation';

/**
 * Packages that must exist only once in the browser, whatever the number of micro-frontends loaded.
 * - Angular and RxJS: two runtimes in one page would break dependency injection and change detection.
 * - The shared workspace libraries: the session (Signals) lives in `@koba/shared-auth`, so the shell and the
 *   remotes must read the very same instance.
 */
const SINGLETONS: readonly string[] = [
  '@angular/core',
  '@angular/common',
  '@angular/router',
  'rxjs',
  '@koba/shared-auth',
  '@koba/shared-ui',
];

type SharedFunction = NonNullable<ModuleFederationConfig['shared']>;

export const kobaShared: SharedFunction = (libraryName, sharedConfig) =>
  SINGLETONS.includes(libraryName) ? { ...sharedConfig, singleton: true } : sharedConfig;

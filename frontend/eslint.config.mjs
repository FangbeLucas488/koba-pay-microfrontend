// Boundaries between Nx projects. Angular/TypeScript rules remain in each application.
import nx from '@nx/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

const onlyDependsOn = (sourceTag, ...tags) => ({ sourceTag, onlyDependOnLibsWithTags: tags });

const boundaries = (allow) => ['error', {
  allow,
  depConstraints: [
    onlyDependsOn('type:app', 'type:lib'),
    onlyDependsOn('type:lib', 'type:lib'),
    onlyDependsOn('scope:shell', 'scope:shared'),
    onlyDependsOn('scope:wallet', 'scope:wallet', 'scope:shared'),
    onlyDependsOn('scope:transactions', 'scope:transactions', 'scope:shared'),
    onlyDependsOn('scope:shared', 'scope:shared'),
  ],
}];

export default [
  {
    files: ['apps/*/src/**/*.ts', 'libs/*/src/**/*.ts'],
    languageOptions: { parser: tsParser },
    // ESLint disable comments target application rules that are not present here.
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'off' },
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': boundaries([]),
    },
  },
  {
    // The only exception: the shell loads Module Federation routes exposed at runtime.
    files: ['apps/koba-shell/src/**/*.ts'],
    rules: {
      '@nx/enforce-module-boundaries': boundaries([
        'mfe-wallet/Routes', 'mfe-wallet/AdminRoutes',
        'mfe-transactions/Routes', 'mfe-transactions/AdminRoutes',
      ]),
    },
  },
];

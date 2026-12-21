import nx from '@nx/eslint-plugin';

export default [
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  ...nx.configs['flat/javascript'],
  {
    ignores: ['**/dist', '**/out-tsc', '**/vitest.config.*.timestamp*', '**/.angular'],
  },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      /*
       * Module boundaries (spec "Règles de découplage"):
       * - a remote may only depend on the shared libraries, never on the other remote nor on the shell;
       * - the shell reaches the remotes at runtime through Module Federation (`import('mfe_wallet/Routes')`);
       * - shared libraries never depend on an application.
       */
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: ['^.*/eslint(\\.base)?\\.config\\.[cm]?[jt]s$', '^.*/module-federation\\.shared$'],
          depConstraints: [
            {
              sourceTag: 'scope:shell',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:wallet', 'scope:transactions'],
            },
            {
              sourceTag: 'scope:wallet',
              onlyDependOnLibsWithTags: ['scope:wallet', 'scope:shared'],
            },
            {
              sourceTag: 'scope:transactions',
              onlyDependOnLibsWithTags: ['scope:transactions', 'scope:shared'],
            },
            { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
          ],
        },
      ],
    },
  },
  {
    files: [
      '**/*.ts',
      '**/*.tsx',
      '**/*.cts',
      '**/*.mts',
      '**/*.js',
      '**/*.jsx',
      '**/*.cjs',
      '**/*.mjs',
    ],
    rules: {},
  },
];

/// <reference types='vitest' />
import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

// Tests of the shared libraries, run with the dependencies of the shell.
export default defineConfig({
  root: import.meta.dirname,
  // Libraries are compiled from libs/; their imports are resolved with the dependencies of this app.
  resolve: { dedupe: [...Object.keys(pkg.dependencies), 'vitest'] },
  plugins: [angular({ tsconfig: 'tsconfig.spec.json' })],
  server: { fs: { allow: ['../..'] } },
  test: {
    name: 'libs',
    dir: '../../libs',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['**/*.spec.ts'],
    setupFiles: ['src/test-setup.ts'],
    coverage: { reportsDirectory: 'coverage/libs', provider: 'v8' as const },
  },
});

/// <reference types='vitest' />
import angular from '@analogjs/vite-plugin-angular';
import { defineConfig } from 'vite';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  root: import.meta.dirname,
  // Libraries are compiled from libs/; their imports are resolved with the dependencies of this app.
  resolve: { dedupe: [...Object.keys(pkg.dependencies), 'vitest'] },
  plugins: [angular({ tsconfig: 'tsconfig.spec.json' })],
  test: {
    name: 'mfe-transactions',
    watch: false,
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.ts'],
    setupFiles: ['src/test-setup.ts'],
    coverage: { reportsDirectory: 'coverage', provider: 'v8' as const },
  },
});

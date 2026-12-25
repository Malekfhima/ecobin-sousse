import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    globalSetup: ['./tests/helpers/globalSetup.ts'],
    setupFiles: ['./tests/helpers/setup.ts'],
    testTimeout: 20000,
    poolOptions: { forks: { minForks: 1, maxForks: 3 } },
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Same files Jest found by default: *.test.ts / *.spec.ts, plus anything under __tests__.
    include: ['**/__tests__/**/*.?(c|m)[jt]s?(x)', '**/*.{test,spec}.?(c|m)[jt]s?(x)'],
    globalSetup: ['test/global-setup.ts'],
    setupFiles: ['test/setup-db.ts'],
  },
});

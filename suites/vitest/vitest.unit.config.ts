import { defineConfig } from 'vitest/config';

// The two money test files alone, with no database: what the runner itself costs.
export default defineConfig({
  root: import.meta.dirname,
  test: { environment: 'node', include: ['__tests__/money.ts', 'test/money.test.ts'] },
});

import { defineConfig } from 'vitest/config';

// #region config
export default defineConfig({
  test: {
    environment: 'node',
    // Jest's default testMatch also ran every file under __tests__.
    include: ['**/*.test.ts', '__tests__/**/*.ts'],
    exclude: ['**/node_modules/**'],
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup-db.ts'],
    // Vitest 5 clears every mock's calls before each test; Jest didn't. Without this line,
    // a check in afterAll only sees the calls the file's last test made.
    clearMocks: false,
    // Jest ran afterAll and afterEach hooks in the order they were declared; Vitest reverses them.
    sequence: { hooks: 'list' },
  },
});
// #endregion

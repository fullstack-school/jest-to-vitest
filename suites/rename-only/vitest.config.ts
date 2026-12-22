import { defineConfig } from 'vitest/config';

// The steps the AI answers give: globals on, the Jest setup files moved across, jest. renamed to vi.
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    globalSetup: './test/global-setup.ts',
    setupFiles: ['./test/setup-db.ts'],
  },
});

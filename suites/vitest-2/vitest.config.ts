import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Jest also ran every file under __tests__, not just *.test.ts.
    include: ['**/*.test.ts', '__tests__/**/*.ts'],
    globalSetup: ['./test/global-setup.ts'],
    // setup-db.ts also mocks nodemailer for every test file (Jest did that implicitly via __mocks__).
    setupFiles: ['./test/setup-db.ts'],
  },
});

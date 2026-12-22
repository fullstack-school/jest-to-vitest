import { afterAll, inject, vi } from 'vitest';

// Every test file gets __mocks__/nodemailer.ts in place of nodemailer.
vi.mock('nodemailer');

// Runs before each test file: point the app's pool at this worker's own database.
const worker = process.env.VITEST_POOL_ID ?? '1';
process.env.DATABASE_URL = `${inject('pgBaseUrl')}/app_test_${worker}`;

afterAll(async () => {
  const { pool } = await import('../src/db.ts');
  await pool.end();
});

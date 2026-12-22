import { afterAll, inject, vi } from 'vitest';

// #region setup
// Jest picked up __mocks__/nodemailer.ts automatically; Vitest needs an explicit vi.mock.
vi.mock('nodemailer');

// Runs before each test file: point the app's pool at this worker's own database.
const worker = process.env.VITEST_POOL_ID ?? '1';
process.env.DATABASE_URL = `${inject('pgBaseUrl')}/app_test_${worker}`;
// #endregion

afterAll(async () => {
  const { pool } = await import('../src/db.ts');
  await pool.end();
});

import { afterAll, inject, vi } from 'vitest';

// Replace nodemailer with __mocks__/nodemailer.ts in every test file. Every message lands in `outbox`.
vi.mock('nodemailer');

// Runs before each test file: point the app's pool at this worker's own database.
// VITEST_POOL_ID is 1..maxWorkers, and global-setup.ts creates one database per CPU.
const worker = process.env.VITEST_POOL_ID ?? '1';
process.env.DATABASE_URL = `${inject('pgBaseUrl')}/app_test_${worker}`;

afterAll(async () => {
  const { pool } = await import('../src/db.ts');
  await pool.end();
});

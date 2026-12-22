// #region setup
// Runs before each test file: point the app's pool at this worker's own database.
const worker = process.env.JEST_WORKER_ID ?? '1';
process.env.DATABASE_URL = `${process.env.PG_BASE_URL}/app_test_${worker}`;
// #endregion

afterAll(async () => {
  const { pool } = await import('../src/db.ts');
  await pool.end();
});

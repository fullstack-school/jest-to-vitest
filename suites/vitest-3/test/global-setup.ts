import { mkdtempSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import type { TestProject } from 'vitest/node';
import { schema } from '../src/db.ts';

declare module 'vitest' {
  export interface ProvidedContext {
    pgBaseUrl: string;
  }
}

// One Postgres for the whole run, and one database per worker (app_test_1, app_test_2, ...),
// so test files running in parallel never see each other's rows.
export default async function globalSetup(project: TestProject) {
  const dir = mkdtempSync(join(tmpdir(), 'shop-pg-'));
  const port = 15432 + Math.floor(Math.random() * 1000);
  const postgres = new EmbeddedPostgres({
    databaseDir: dir,
    port,
    user: 'postgres',
    password: 'postgres',
    persistent: false,
    onLog: () => {},
    onError: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  const base = `postgres://postgres:postgres@127.0.0.1:${port}`;
  const admin = new pg.Client({ connectionString: `${base}/postgres` });
  await admin.connect();
  for (let worker = 1; worker <= availableParallelism(); worker++) {
    await admin.query(`CREATE DATABASE app_test_${worker}`);
    const db = new pg.Client({ connectionString: `${base}/app_test_${worker}` });
    await db.connect();
    await db.query(schema);
    await db.end();
  }
  await admin.end();
  project.provide('pgBaseUrl', base);

  return async () => {
    await postgres.stop();
  };
}

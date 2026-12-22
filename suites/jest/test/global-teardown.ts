import type EmbeddedPostgres from 'embedded-postgres';

export default async function globalTeardown() {
  await (globalThis as { __postgres?: EmbeddedPostgres }).__postgres?.stop();
}

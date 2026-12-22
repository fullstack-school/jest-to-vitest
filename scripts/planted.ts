// Runs every suite once with no bug, then once per planted bug (src/bugs.ts), and records
// whether the suite went red. A suite "catches" a bug when its run exits non-zero.
import { mkdirSync, writeFileSync } from 'node:fs';
import { runSuite } from './run-suite.ts';

// #region bugs
const BUGS = [
  'total-ignores-qty', // money.ts: one unit per line, whatever the quantity
  'format-drops-cents', // money.ts: $19.99 prints as $19
  'welcome-wrong-recipient', // mailer.ts: the welcome email goes to the shop
  'welcome-on-duplicate', // app.ts: a second signup with the same email sends another email
  'charge-random-key', // app.ts: a retried order gets a new idempotency key
  'order-saved-on-decline', // app.ts: a declined payment still writes the order row
  'decline-calls-network', // app.ts: a decline calls the provider directly, bypassing the client
  'invite-ttl-days', // invites.ts: invites last 24 days, not 24 hours
  'invite-expiry-inclusive', // invites.ts: an invite still works at the second it expires
  'invite-reusable', // app.ts: one invite can be accepted twice
];
// #endregion

const suites = process.argv.slice(2).length
  ? process.argv.slice(2)
  : ['jest', 'vitest-1', 'vitest-2', 'vitest-3', 'vitest', 'rename-only'];

const rows: Array<{ suite: string; bug: string; caught: boolean; tests: number; failed: number }> =
  [];
for (const suite of suites) {
  for (const bug of ['none', ...BUGS]) {
    const run = runSuite(suite, bug === 'none' ? {} : { PLANTED_BUG: bug });
    rows.push({ suite, bug, caught: run.exitCode !== 0, tests: run.tests, failed: run.failed });
    const mark =
      bug === 'none'
        ? run.exitCode === 0
          ? 'green'
          : 'RED'
        : run.exitCode !== 0
          ? 'caught'
          : 'MISSED';
    console.log(
      `${suite.padEnd(12)} ${bug.padEnd(24)} ${mark.padEnd(7)} ${run.failed}/${run.tests} failed`,
    );
  }
}
mkdirSync('logs', { recursive: true });
writeFileSync('logs/planted.json', `${JSON.stringify(rows, null, 2)}\n`);

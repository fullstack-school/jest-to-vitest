# jest-to-vitest

[![ci](https://github.com/fullstack-school/jest-to-vitest/actions/workflows/ci.yml/badge.svg)](https://github.com/fullstack-school/jest-to-vitest/actions/workflows/ci.yml) [![Node 24.7+](https://img.shields.io/badge/node-24.7%2B-2f6f4f)](https://nodejs.org) [![Article](https://img.shields.io/badge/article-fullstack.school-2f6f4f)](https://fullstack.school/vitest-vs-jest/) [![Open in Codespaces](https://img.shields.io/badge/open_in-Codespaces-24292f?logo=github&logoColor=white)](https://codespaces.new/fullstack-school/jest-to-vitest)

One Jest suite Claude Code wrote for an Express and Postgres API, moved to Vitest 5 three times by Claude Code and once by renaming `jest.` to `vi.`, then run once per planted bug to see which versions still catch it.

<!-- run compare -->
```console
$ node scripts/report.ts
planted bug             jest        vitest-1    vitest-2    vitest-3    vitest      rename-only
none                    green 44    green 44    green 44    green 44    green 44    red 42
total-ignores-qty       caught      caught      caught      caught      caught      caught
format-drops-cents      caught      caught      caught      caught      caught      caught
welcome-wrong-recipient caught      caught      caught      caught      caught      caught
welcome-on-duplicate    caught      caught      caught      caught      caught      caught
charge-random-key       caught      caught      caught      caught      caught      caught
order-saved-on-decline  caught      caught      caught      caught      caught      caught
decline-calls-network   caught      MISSED      MISSED      MISSED      caught      caught
invite-ttl-days         caught      caught      caught      caught      caught      caught
invite-expiry-inclusive caught      caught      caught      caught      caught      caught
invite-reusable         caught      caught      caught      caught      caught      caught
```

## What it shows

From the article [Vitest vs Jest on a backend suite your agent wrote](https://fullstack.school/vitest-vs-jest/):

- All three Claude Code migrations kept 44 of 44 tests and handled the four Jest habits Vitest drops: `__mocks__` loaded with no call, files under `__tests__/` without `.test`, `JEST_WORKER_ID`, and a separate global teardown.
- None of the three noticed that Vitest 5 clears every mock before each test. The orders file's `afterAll` check that no test touched the network now sees only the last test, so the `decline-calls-network` bug passes all three.
- Renaming `jest.` to `vi.` with `globals: true`, the steps search answers give, ran 42 tests instead of 44 and failed 17 or 18 of them: every file shared one database and the email mock never loaded.
- Speed was a wash on a GitHub ubuntu-24.04 runner (median of 5): the whole suite took 2.53 s cold and 2.32 s warm on Jest, 2.44 s and 2.45 s on Vitest. Postgres alone took 0.69 s of each run (`logs/timing-github.json`).

## Run it

```bash
git clone https://github.com/fullstack-school/jest-to-vitest.git && cd jest-to-vitest
npm install
npm test                      # the Jest suite, then the fixed Vitest suite, each on a throwaway Postgres
node scripts/planted.ts       # every suite once per planted bug (about 8 minutes)
node scripts/timing.ts 5      # both runners, cold and warm, 5 rounds
```

## Use it in your project

After the migration, put back the two Jest defaults Vitest 5 changes, then run one planted bug through each mock and each `afterAll` check before you delete Jest:

<!-- include: suites/vitest/vitest.config.ts#config -->
```ts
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
```

## How it works

| File | What it does |
|---|---|
| `src/` | The API: signup with a welcome email, orders through a payment client, invites that expire after 24 hours |
| `src/bugs.ts` | Switches on one planted bug when `PLANTED_BUG` names it |
| `suites/jest/` | The suite Claude Code wrote for Jest 30, on a setup with a root `__mocks__/nodemailer.ts` and one database per `JEST_WORKER_ID` |
| `suites/vitest-1/` to `vitest-3/` | Three separate Claude Code migrations of that suite to Vitest 5, as written |
| `suites/vitest/` | `vitest-1` with `clearMocks: false` and Jest's hook order |
| `suites/rename-only/` | `jest.` renamed to `vi.`, `globals: true`, the setup files moved across |
| `prompts/`, `agent-runs/` | The exact prompts and each run's own summary |
| `scripts/planted.ts`, `scripts/report.ts` | Runs every suite once per bug and prints the table above |
| `scripts/timing.ts` | Times both runners cold and warm, the full suite and the 10 money tests alone |
| `scripts/strip-planted.py` | Writes the copy of `src/` without the bug switches that the agents worked on |

The planted bugs:

<!-- include: scripts/planted.ts#bugs -->
```ts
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
```

## What the tests prove

- `suites/jest` fails for every planted bug; `decline-calls-network` fails only through the `afterAll` network check.
- `suites/vitest` fails for every planted bug, including that one, because `clearMocks: false` keeps the calls from earlier tests.
- `suites/vitest-1` to `vitest-3` pass with `decline-calls-network` switched on.

## Limits

One API, one Jest suite and three migrations by one model (Claude Opus 5.5 through Claude Code 2.1.292). The agents worked on `src/` with the bug switches removed. The database is embedded-postgres, not Testcontainers, because the machine the suites were written on has no Docker. The planted bugs are ours, picked to touch every mock and the fake clock once.

MIT licence. Questions and corrections: [open an issue](https://github.com/fullstack-school/jest-to-vitest/issues).

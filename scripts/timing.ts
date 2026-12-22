// Times the same 44 tests (and the 10 money tests alone, with no database) under Jest and under Vitest: cold (transform caches deleted first)
// and warm (the next run, caches in place), alternating runners, N rounds. Also times Postgres
// alone (initdb, start, stop), since every run of either suite starts one.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import { runSuite } from './run-suite.ts';

const rounds = Number(process.argv[2] ?? 5);

function clearCaches(suite: string): void {
  if (suite === 'jest') {
    spawnSync('npx', ['jest', '-c', 'suites/jest/jest.config.cjs', '--clearCache']);
  } else {
    rmSync(`suites/${suite}/node_modules/.vite`, { recursive: true, force: true });
    rmSync(`suites/${suite}/.vitest`, { recursive: true, force: true });
    rmSync('node_modules/.vite', { recursive: true, force: true });
    rmSync('node_modules/.vitest', { recursive: true, force: true });
  }
}

async function postgresAlone(): Promise<number> {
  const started = performance.now();
  const pg = new EmbeddedPostgres({
    databaseDir: mkdtempSync(join(tmpdir(), 'pg-alone-')),
    port: 25432 + Math.floor(Math.random() * 1000),
    user: 'postgres',
    password: 'postgres',
    persistent: false,
    onLog: () => {},
    onError: () => {},
  });
  await pg.initialise();
  await pg.start();
  await pg.stop();
  return Math.round(performance.now() - started);
}

const samples: Record<string, number[]> = {};
const add = (key: string, ms: number) => {
  samples[key] ??= [];
  samples[key].push(ms);
};

for (let round = 1; round <= rounds; round++) {
  const order = round % 2 ? ['jest', 'vitest'] : ['vitest', 'jest'];
  for (const suite of order) {
    clearCaches(suite);
    const cold = runSuite(suite);
    const warm = runSuite(suite);
    if (cold.exitCode !== 0 || warm.exitCode !== 0) throw new Error(`${suite} failed`);
    add(`${suite} cold`, cold.wallMs);
    add(`${suite} warm`, warm.wallMs);
    clearCaches(suite);
    const unitCold = runSuite(suite, {}, true);
    const unitWarm = runSuite(suite, {}, true);
    if (unitCold.tests !== 10 || unitWarm.exitCode !== 0)
      throw new Error(`${suite} unit run failed`);
    add(`${suite} unit cold`, unitCold.wallMs);
    add(`${suite} unit warm`, unitWarm.wallMs);
  }
  add('postgres alone', await postgresAlone());
  console.log(`round ${round}/${rounds} done`);
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};
const result = {
  date: new Date().toISOString(),
  machine: `${cpus()[0]?.model ?? 'unknown'} (${availableParallelism()} vCPU)`,
  runner: process.env.ImageOS ? `GitHub Actions ${process.env.ImageOS}` : 'local',
  node: process.version,
  rounds,
  medianMs: Object.fromEntries(Object.entries(samples).map(([k, v]) => [k, median(v)])),
  samplesMs: samples,
};
// #region print
console.log(JSON.stringify(result.medianMs));
// #endregion
mkdirSync('logs', { recursive: true });
writeFileSync(
  `logs/timing-${result.runner === 'local' ? 'local' : 'github'}.json`,
  `${JSON.stringify(result, null, 2)}\n`,
);

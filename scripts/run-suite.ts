import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export type SuiteRun = {
  suite: string;
  exitCode: number;
  tests: number;
  failed: number;
  wallMs: number;
};

// Runs one suite folder under its own runner and reads the runner's JSON report.
export function runSuite(suite: string, env: Record<string, string> = {}, unit = false): SuiteRun {
  const dir = mkdtempSync(join(tmpdir(), 'suite-'));
  const report = join(dir, 'report.json');
  const isJest = suite === 'jest';
  const args = isJest
    ? [
        'jest',
        '-c',
        `suites/${suite}/jest${unit ? '.unit' : ''}.config.cjs`,
        '--json',
        '--outputFile',
        report,
      ]
    : unit
      ? ['vitest', 'run', '--config', `suites/${suite}/vitest.unit.config.ts`]
      : ['vitest', 'run', '--root', `suites/${suite}`];
  if (!isJest) args.push('--reporter=json', '--outputFile', report);
  const started = performance.now();
  const res = spawnSync('npx', args, {
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: 180_000,
  });
  const wallMs = Math.round(performance.now() - started);
  let tests = 0;
  let failed = 0;
  try {
    const json = JSON.parse(readFileSync(report, 'utf8'));
    tests = json.numTotalTests;
    failed = json.numFailedTests;
  } catch {
    // No report: the runner crashed before writing one. The exit code says so.
  }
  rmSync(dir, { recursive: true, force: true });
  return { suite, exitCode: res.status ?? 1, tests, failed, wallMs };
}

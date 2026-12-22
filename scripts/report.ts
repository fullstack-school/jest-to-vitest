// Prints logs/planted.json as a table: one row per planted bug, one column per suite.
import { readFileSync } from 'node:fs';

type Row = { suite: string; bug: string; caught: boolean; tests: number; failed: number };
const rows: Row[] = JSON.parse(readFileSync('logs/planted.json', 'utf8'));
const suites = [...new Set(rows.map((r) => r.suite))];
const bugs = [...new Set(rows.map((r) => r.bug))];
const cell = (suite: string, bug: string) => {
  const r = rows.find((x) => x.suite === suite && x.bug === bug);
  if (!r) return '';
  if (bug === 'none') return r.caught ? `red ${r.tests}` : `green ${r.tests}`;
  return r.caught ? 'caught' : 'MISSED';
};
console.log(['planted bug'.padEnd(24), ...suites.map((s) => s.padEnd(12))].join('').trimEnd());
for (const bug of bugs) {
  console.log([bug.padEnd(24), ...suites.map((s) => cell(s, bug).padEnd(12))].join('').trimEnd());
}

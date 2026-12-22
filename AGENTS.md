# AGENTS.md

Instructions for coding agents working in this repo. It is the example code for the fullstack.school
article "Vitest vs Jest on a backend suite your agent wrote" (https://fullstack.school/vitest-vs-jest/).

- Node 24.7 or later runs the TypeScript in `src/` and `scripts/` directly: no build step. Imports use the
  `.ts` extension, and only type syntax Node can strip is allowed (`erasableSyntaxOnly`).
- `suites/<name>/` each hold one version of the test suite, with `src` linked to the repo's `src/`.
  `suites/jest` and `suites/vitest-1` to `vitest-3` are what Claude Code wrote: keep them as they are.
- `src/bugs.ts` switches on one planted bug when `PLANTED_BUG` names it. Never set it outside
  `scripts/planted.ts`.
- `npm run check` runs the type check, Biome and both runners' suites. Run it before you finish.
- The README is checked in CI against the fullstack.school README standard
  (https://github.com/fullstack-school/example-kit). Code blocks marked `<!-- include: file#region -->` are
  copied from the `#region` markers in the source: change the source, then run
  `npx --yes -p github:fullstack-school/example-kit check-readme --fix`.

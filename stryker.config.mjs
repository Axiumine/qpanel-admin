import { availableParallelism } from 'node:os'
import process from 'node:process'

import { EXCLUDED, mutatePatterns } from './scripts/mutation-shards.mjs'

// CI mutates one part of src/ per job (`MUTATION_SHARD`, scripts/mutation-shards.mjs); without it, all of it in one run. The score
// asked of each part is the same 100.
const shard = process.env.MUTATION_SHARD

// ⚠️ Vitest reads this variable after every option, so it would override the single worker Stryker's runner asks for. With
// several, a bail can cancel the next mutant's run: no test runs, and the mutant is reported as survived.
delete process.env.VITEST_MAX_WORKERS

/**
 * Mutation testing gate: 100, the same as the four services and qpanel-common.
 *
 * Coverage proves a line ran. Mutation proves a test would have failed had that line been wrong. Do not lower
 * `thresholds.break`, and do not add `ignoreStatic` to silence a survivor: it masks real gaps, and the survivor it
 * appears to fix is usually a load-time mutant that needs a dynamic `await import()` or code built inside a call (see
 * the note on `createAppRouteTree` in src/router.tsx).
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  testRunner: 'vitest',
  // The suite without the property tests (`test/property/`): see the file.
  vitest: { configFile: 'vitest.mutation.config.ts' },
  coverageAnalysis: 'perTest',
  reporters: ['clear-text', 'progress', 'html'],
  /**
   * One worker per core, minus four on a workstation so the desktop stays usable; on CI one per core, with no spare.
   *
   * ⚠️ "It still scored 100" is **not** a measure of a good concurrency, and must not justify the next change. A
   * starved worker misses a `waitFor` deadline, the test fails, and Stryker records the mutant as *killed*: overload
   * inflates the score, so 100 at any concurrency is consistent with a gate that has quietly stopped checking. What to
   * compare when touching this is the set of mutants that timed out, where load surfaces first.
   */
  concurrency: process.env.CI ? availableParallelism() : Math.max(1, availableParallelism() - 4),
  timeoutMS: 60000,
  // The first run, all tests once with coverage, takes longer than Stryker's 5 minutes on the slower CI runners: the v0.2.0 release
  // lost a part to it before a single mutant was tried. Time, not a threshold.
  dryRunTimeoutMinutes: 15,
  thresholds: { high: 100, low: 100, break: 100 },
  // The sandbox is a file-by-file copy of the repo, and `copyFile` refuses a symlink that points at a directory:
  // `.claude/skills/*` are symlinks into `.agents/`, and the first one aborts the whole run with `EISDIR` before a
  // single mutant exists. None of these are inputs to a test anyway.
  //
  // `.qodana` is the scan output and the largest of them. `disableTypeChecks` descends into dotted directories, so
  // copying it logs a `ParseError` for Qodana's own HTML report on every run. The env files hold this repo's own
  // settings: keeping them out of the sandbox keeps them out of one more place, and the tests read none of them
  // (`envDir: false` in vitest.config.ts).
  ignorePatterns: ['.agents', '.claude', '.qodana', 'coverage', 'dist', '.env', '.env.*'],
  // What is left out, always:
  // - `src/gql/**`, graphql-codegen output: `graphql()` document maps and generated types. Mutating a generated file tests the
  //   generator, and the mutants are unkillable by design: the document strings are compared by identity, so flipping a character
  //   in one produces a document no test can send.
  // - `src/main.tsx`, `createRoot(document.getElementById('root')!).render(...)`. Excluded from coverage for the same reason (see
  //   vitest.config.ts): it runs only against a real document, and the one thing it could get wrong (mounting the wrong tree) is
  //   what every other test already covers.
  // - `src/vite-env.d.ts`, ambient type declarations. No runtime, nothing to mutate.
  mutate: shard ? mutatePatterns(shard) : ['src/**/*.{ts,tsx}', ...EXCLUDED.map((pattern) => `!${pattern}`)]
}

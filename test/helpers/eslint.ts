import { ESLint } from 'eslint'
import { beforeAll } from 'vitest'

/**
 * How long the linter may take to come up. Its first lint loads the flat config with every plugin and parser it names: work no
 * test can do less of, and several seconds of it on a runner whose cores are all busy.
 */
const LINTER_LOAD_TIMEOUT_MS = 60_000

/**
 * One linter for a test file, loaded before its first test: the load is not charged to whichever test happens to run first, and the
 * tests, which lint a few lines each, keep the ordinary timeout. Called at the top level of the file.
 */
export const warmedLinter = (): ESLint => {
  const eslint = new ESLint()

  beforeAll(async () => {
    await eslint.lintText('', { filePath: 'src/warmUp.ts' })
  }, LINTER_LOAD_TIMEOUT_MS)

  return eslint
}

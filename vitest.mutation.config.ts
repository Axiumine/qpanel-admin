import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'

import base from './vitest.config'

/**
 * What the mutation gate runs (`stryker.config.mjs`): the suite of `vitest.config.ts` without `test/property/`. Those tests draw
 * random inputs, and a random input must not decide whether a mutant is killed: the score would differ from run to run. Every
 * mutant is killed by a test with inputs of its own.
 */
export default mergeConfig(base, defineConfig({ test: { exclude: [...configDefaults.exclude, 'test/property/**'] } }))

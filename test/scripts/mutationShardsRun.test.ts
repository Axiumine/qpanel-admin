import { join } from 'node:path'
import process from 'node:process'

import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest'

import { SHARDS } from '../../scripts/mutation-shards.mjs'

/*
 * `scripts/mutation-shards.mjs` run as a script, in this process: the child process of mutationShards.test.ts adds nothing to the
 * coverage. The files of src/ are made up, so that both answers can be asked for.
 */
const tree = vi.hoisted(() => ({ files: [] as string[] }))

vi.mock('node:fs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:fs')>()),
  globSync: () => tree.files
}))

const SCRIPT = join(import.meta.dirname, '..', '..', 'scripts', 'mutation-shards.mjs')

/** One made-up file for every entry of the parts, so that the split of them is clean. */
const CLEAN = Object.values(SHARDS)
  .flat()
  .map((entry) => (entry.endsWith('/') ? `${entry}made-up.ts` : entry))

/** Loads the script anew, with `started` as the file Node was asked to run. */
const run = async (started: string) => {
  process.argv = [process.execPath, started]
  vi.resetModules()
  await import('../../scripts/mutation-shards.mjs')
}

describe('mutation-shards, run as a script', () => {
  const argv = process.argv
  let out: MockInstance
  let err: MockInstance

  beforeEach(() => {
    tree.files = CLEAN
    out = vi.spyOn(process.stdout, 'write').mockImplementation(() => true)
    err = vi.spyOn(process.stderr, 'write').mockImplementation(() => true)
    // The script ends the process on a bad split: here that is a throw, so that nothing after it runs.
    vi.spyOn(process, 'exit').mockImplementation((code) => {
      throw new Error(`exit ${String(code)}`)
    })
  })

  afterEach(() => {
    process.argv = argv
    vi.restoreAllMocks()
  })

  it('prints the names the workflow builds its matrix from, when every file is in one part', async () => {
    await run(SCRIPT)

    expect(out).toHaveBeenCalledExactlyOnceWith(`shards=${JSON.stringify(Object.keys(SHARDS))}\n`)
    expect(err).not.toHaveBeenCalled()
  })

  it('says what is wrong and exits 1, naming no part, when a file is in none', async () => {
    tree.files = [...CLEAN, 'src/unplaced.ts']

    await expect(run(SCRIPT)).rejects.toThrow('exit 1')

    expect(err).toHaveBeenCalledExactlyOnceWith(
      'src/unplaced.ts is in no mutation shard.\nFix SHARDS in scripts/mutation-shards.mjs.\n'
    )
    expect(out).not.toHaveBeenCalled()
  })

  it('does nothing when it is only imported', async () => {
    tree.files = []

    await run(join(import.meta.dirname, 'another.mjs'))

    expect(out).not.toHaveBeenCalled()
    expect(err).not.toHaveBeenCalled()
  })
})

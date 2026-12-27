import { execFileSync } from 'node:child_process'
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { mutatePatterns, problems, SHARDS, sourceFiles } from '../../scripts/mutation-shards.mjs'

const ROOT = join(import.meta.dirname, '..', '..')

/** The files one `mutate` list picks: its patterns in order, a `!` one taking away. */
const picked = (patterns: readonly string[]) => {
  const files = new Set<string>()

  for (const pattern of patterns) {
    const negated = pattern.startsWith('!')

    for (const file of globSync(negated ? pattern.slice(1) : pattern, { cwd: ROOT })) {
      if (negated) files.delete(file)
      else files.add(file)
    }
  }

  return [...files]
}

describe('the mutation shards', () => {
  it('hold every source file that is mutated, each in exactly one shard, and name nothing that is gone', () => {
    expect(problems(sourceFiles(ROOT))).toEqual([])
  })

  it('give Stryker patterns that pick every such file once, and no generated or excluded one', () => {
    const all = Object.keys(SHARDS).flatMap((name) => picked(mutatePatterns(name)))

    expect(all.toSorted()).toEqual(sourceFiles(ROOT))
    expect(all.some((file) => file.startsWith('src/gql/') || file === 'src/vite-env.d.ts')).toBe(false)
    expect(all).toContain('src/router.tsx')
    expect(all).toContain('src/main.tsx')
  })

  it('say which file is in no shard or in two, and which entry holds nothing', () => {
    const shards = { one: ['src/a/', 'src/b.ts'], two: ['src/a/x.ts', 'src/gone/'] }

    expect(problems(['src/a/x.ts', 'src/b.ts', 'src/new/c.ts', 'src/b.tsx'], shards)).toEqual([
      'src/a/x.ts is in more than one mutation shard: one, two.',
      'src/new/c.ts is in no mutation shard.',
      'src/b.tsx is in no mutation shard.',
      'src/gone/ of the mutation shard two holds no file.'
    ])
  })

  // Vite takes literals alone there and Stryker rewrites every literal of a file it mutates: see assets/countryFlagFiles.ts.
  it('mutate no file with a Vite glob import, which would not load in the run of its shard', () => {
    const globbing = sourceFiles(ROOT).filter((file) =>
      /import\.meta\.glob\s*[<(]/u.test(readFileSync(join(ROOT, file), 'utf8'))
    )

    expect(globbing).toEqual([])
  })

  it('refuse a shard that does not exist, which would mutate nothing and pass', () => {
    expect(() => mutatePatterns('page')).toThrow('No mutation shard named "page"')
  })

  it('print, run as a script, the names the workflow builds its matrix from', () => {
    const out = execFileSync(process.execPath, [join(ROOT, 'scripts', 'mutation-shards.mjs')], { encoding: 'utf8' })

    expect(out).toBe(`shards=${JSON.stringify(Object.keys(SHARDS))}\n`)
  })
})

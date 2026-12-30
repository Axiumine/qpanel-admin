import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '..', '..')

describe('the sources Stryker mutates', () => {
  // Vite takes literals alone there and Stryker rewrites every literal of a file it mutates: see assets/countryFlagFiles.ts.
  it('hold no Vite glob import, which would not load in the mutation run', () => {
    const sources = globSync('src/**/*.{ts,tsx}', { cwd: ROOT }).filter((file) => !file.startsWith('src/gql/'))
    const globbing = sources.filter((file) => /import\.meta\.glob\s*[<(]/u.test(readFileSync(join(ROOT, file), 'utf8')))

    expect(sources.length).toBeGreaterThan(0)
    expect(globbing).toEqual([])
  })
})

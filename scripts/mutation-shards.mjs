#!/usr/bin/env node
//
// The parts the CI mutation run is split into (`.github/workflows/gates.yml`, job `mutation`), and the check that every source file
// Stryker mutates is in exactly one of them: a file in none would never be mutated and the run would stay green.
//
// Run directly, it checks the parts against the files of src/ and prints `shards=[...]`, which the workflow's matrix reads.
// `test/scripts/mutationShards.test.ts` runs the same check in `yarn test`. `stryker.config.mjs` reads the parts when
// `MUTATION_SHARD` names one; without it, as in a plain `yarn test:mutation`, the whole of src/ is mutated in one run.
//
// A new directory of src/ goes in one of the parts: put it where its pages' tests are slowest to repeat the least.

import { globSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

/** What Stryker never mutates: the reasons are beside `mutate` in stryker.config.mjs. */
export const EXCLUDED = ['src/gql/**', 'src/vite-env.d.ts']

/** Each part: directories of src/ (ending in `/`) and single files. */
export const SHARDS = {
  pages: ['src/pages/'],
  records: [
    'src/accounts/',
    'src/clients/',
    'src/components/clients/',
    'src/components/databases/',
    'src/components/domains/',
    'src/components/gpus/',
    'src/components/isoImages/',
    'src/components/registrars/',
    'src/databases/',
    'src/domains/',
    'src/gpus/',
    'src/isoImages/',
    'src/registrars/'
  ],
  machines: [
    'src/components/connection/',
    'src/components/datacenters/',
    'src/components/instances/',
    'src/components/servers/',
    'src/components/ssh/',
    'src/components/systemUsers/',
    'src/connection/',
    'src/datacenters/',
    'src/instances/',
    'src/servers/',
    'src/ssh/',
    'src/systemUsers/'
  ],
  core: [
    'src/api/',
    'src/audit/',
    'src/auth/',
    'src/components/audit/',
    'src/components/layout/',
    'src/components/notes/',
    'src/components/settings/',
    'src/components/stats/',
    'src/components/ui/',
    'src/export/',
    'src/lib/',
    'src/lists/',
    'src/notes/',
    'src/reporting/',
    'src/stats/',
    'src/env.ts',
    'src/main.tsx',
    'src/router.tsx'
  ]
}

const patternOf = (entry) => (entry.endsWith('/') ? `${entry}**/*.{ts,tsx}` : entry)

/** Stryker's `mutate` list for one part. A name that is no part is refused: it would mutate nothing and pass. */
export const mutatePatterns = (shard) => {
  if (!Object.hasOwn(SHARDS, shard)) throw new Error(`No mutation shard named "${shard}": ${Object.keys(SHARDS).join(', ')}.`)

  return [...SHARDS[shard].map(patternOf), ...EXCLUDED.map((pattern) => `!${pattern}`)]
}

/** Every file of src/ that Stryker mutates, under `root`. */
export const sourceFiles = (root) =>
  globSync('src/**/*.{ts,tsx}', { cwd: root })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => !file.startsWith('src/gql/') && !EXCLUDED.includes(file))
    .toSorted()

const holds = (entry, file) => (entry.endsWith('/') ? file.startsWith(entry) : file === entry)

/** What is wrong with a split of these files, a sentence each: a file in no part or in two, an entry that holds no file. */
export const problems = (files, shards = SHARDS) => {
  const found = []

  for (const file of files) {
    const names = Object.keys(shards).filter((name) => shards[name].some((entry) => holds(entry, file)))

    if (names.length === 0) found.push(`${file} is in no mutation shard.`)
    if (names.length > 1) found.push(`${file} is in more than one mutation shard: ${names.join(', ')}.`)
  }

  for (const [name, entries] of Object.entries(shards)) {
    for (const entry of entries) {
      if (!files.some((file) => holds(entry, file))) found.push(`${entry} of the mutation shard ${name} holds no file.`)
    }
  }

  return found
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const found = problems(sourceFiles(join(import.meta.dirname, '..')))

  if (found.length > 0) {
    process.stderr.write(`${found.join('\n')}\nFix SHARDS in scripts/mutation-shards.mjs.\n`)
    process.exit(1)
  }

  process.stdout.write(`shards=${JSON.stringify(Object.keys(SHARDS))}\n`)
}

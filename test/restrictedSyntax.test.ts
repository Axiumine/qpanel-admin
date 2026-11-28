import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { warmedLinter } from './helpers/eslint'

/*
 * The `no-restricted-syntax` blocks in `eslint.config.js`, proved one selector at a time.
 *
 * A rule nobody exercises is a comment, and in this repo it is worse than that: every block in the flat config is
 * scoped to a glob, so a rule filed under the wrong one is inert and reads exactly like a rule that holds. Each
 * fixture below is the *exact* shape the block exists to refuse (including the assignment form, which a
 * `Property`-only selector would let through), and the last one is the compliant shape, which must stay silent.
 *
 * ⚠️ **The lint path matters as much as the code.** `lintText` is given a path under `src/`, which is where the
 * storage rule applies; passing a bare filename would lint against no glob at all and pass whatever the config said.
 *
 * The fixtures are `.ts.fixture` rather than `.ts` on purpose: a real `.ts` under `test/` would be linted by
 * `yarn lint` and report the very findings it is here to contain, and adding it to `ignores` would then hide it from
 * this suite too.
 */

// Resolved from the working directory rather than from `import.meta.url`: vite rewrites that to a non-file URL in the
// transformed module and `readFile` refuses it. Every script here runs vitest from the repo root.
const FIXTURES = join(process.cwd(), 'test/fixtures/restrictedSyntax')

const eslint = warmedLinter()

const TLS_MESSAGE = 'Certificate verification stays on.'
const RANDOM_MESSAGE = 'Never use Math.random'
const STORAGE_MESSAGE = 'No web storage in the shipped code'

const lintFixture = async (name: string, filePath = 'src/restrictedSyntaxFixture.ts') => {
  const code = await readFile(join(FIXTURES, `${name}.ts.fixture`), 'utf8')
  const [result] = await eslint.lintText(code, { filePath })

  return (result?.messages ?? []).filter((message) => message.ruleId === 'no-restricted-syntax')
}

describe('the no-restricted-syntax blocks fire on every shape they name', () => {
  it.each([
    ['assignment-reject-unauthorized', TLS_MESSAGE],
    ['property-reject-unauthorized', TLS_MESSAGE],
    ['computed-property-reject-unauthorized', TLS_MESSAGE],
    ['member-node-tls-reject-unauthorized', TLS_MESSAGE],
    ['literal-node-tls-reject-unauthorized', TLS_MESSAGE],
    ['math-random', RANDOM_MESSAGE],
    ['local-storage-direct', STORAGE_MESSAGE],
    ['session-storage-through-window', STORAGE_MESSAGE]
  ])('reports %s exactly once', async (fixture, expected) => {
    const messages = await lintFixture(fixture)

    expect(messages).toHaveLength(1)
    expect(messages[0]?.message).toContain(expected)
    expect(messages[0]?.severity).toBe(2)
  })
})

describe('the scoping', () => {
  // The storage rule is for the shipped code. The tests assert that nothing is stored, and so must be able to name the
  // storage objects.
  it.each(['local-storage-direct', 'session-storage-through-window'])('leaves %s alone under test/', async (fixture) => {
    expect(await lintFixture(fixture, 'test/restrictedSyntaxFixture.ts')).toStrictEqual([])
  })

  // ...while the rules that hold everywhere still hold there.
  it.each(['assignment-reject-unauthorized', 'math-random'])('still reports %s under test/', async (fixture) => {
    expect(await lintFixture(fixture, 'test/restrictedSyntaxFixture.ts')).toHaveLength(1)
  })
})

describe('the blocks stay silent on the shape this app carries', () => {
  it('reports nothing on the compliant code', async () => {
    expect(await lintFixture('compliant')).toStrictEqual([])
  })
})

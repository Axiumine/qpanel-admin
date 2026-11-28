import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { warmedLinter } from './helpers/eslint'

/*
 * The `no-restricted-imports` block of `eslint.config.js`: the SPA may import `@thedoctorweb_agency/qpanel-common` only from its three
 * browser-safe folders, `auth/*`, `catalogues/*` and `connection/*` (ADR-010). Every other subpath imports Node code (`pg`,
 * `kysely`, `node:crypto`), and the bare package name has no export.
 *
 * A static import is the `no-restricted-imports` rule's and a dynamic `import()` is a `no-restricted-syntax` selector's, which the rule
 * cannot read; both are asked here, because either way the bundle would carry Node code.
 *
 * Proved the way `restrictedSyntax.test.ts` proves its blocks, and for the same reasons: the config block is scoped to a glob, so a rule
 * filed under the wrong one is inert and reads exactly like a rule that holds, and `lintText` is given a path under `src/` for that
 * reason. The fixtures are `.ts.fixture` so that `yarn lint` does not lint the very imports they exist to contain.
 */

const FIXTURES = join(process.cwd(), 'test/fixtures/restrictedImports')

const eslint = warmedLinter()

const MESSAGE = 'The SPA may import only the browser-safe parts of qpanel-common'

const lintFixture = async (name: string, filePath = 'src/restrictedImportsFixture.ts') => {
  const code = await readFile(join(FIXTURES, `${name}.ts.fixture`), 'utf8')
  const [result] = await eslint.lintText(code, { filePath })

  return (result?.messages ?? []).filter(
    (message) => message.ruleId === 'no-restricted-imports' || message.ruleId === 'no-restricted-syntax'
  )
}

describe('the browser-safe folders of qpanel-common are importable', () => {
  it.each(['auth-credentials', 'catalogues-roles', 'connection-outputs', 'dynamic-import-auth', 'dynamic-import-connection'])(
    'reports nothing for %s',
    async (fixture) => {
      expect(await lintFixture(fixture)).toStrictEqual([])
    }
  )
})

describe('every other way into qpanel-common is refused', () => {
  it.each([
    'session-keyspace',
    'encryption-secret-cipher',
    'db-create-database',
    'type-import-db-schema',
    'bare-package',
    'dynamic-import-session',
    're-export-session'
  ])('reports %s exactly once', async (fixture) => {
    const messages = await lintFixture(fixture)

    expect(messages).toHaveLength(1)
    expect(messages[0]?.message).toContain(MESSAGE)
    expect(messages[0]?.severity).toBe(2)
  })

  it('holds under test/ too', async () => {
    expect(await lintFixture('session-keyspace', 'test/restrictedImportsFixture.ts')).toHaveLength(1)
  })
})

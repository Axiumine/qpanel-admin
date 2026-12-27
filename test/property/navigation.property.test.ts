import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { safeRedirect } from '@/auth/safeRedirect'
import { environmentOf, ENVIRONMENTS } from '@/domains/environment'
import { engineBySlug, engineOf, ENGINES } from '@/instances/engines'
import { createAppRouter } from '@/router'

const ORIGIN = window.location.origin

/** Candidates that look like the ways out of a site, glued in any order, besides any text at all. */
const candidates = fc.oneof(
  fc.string({ unit: 'binary' }),
  fc.webUrl({ withQueryParameters: true, withFragments: true }),
  fc
    .array(
      fc.constantFrom(
        '/',
        '\\',
        '.',
        '..',
        ':',
        '@',
        '?',
        '#',
        '%2f',
        '%2e',
        '\t',
        '\n',
        ' ',
        'http:',
        'javascript:',
        'data:',
        'evil.example',
        'login',
        'setup',
        'a',
        ORIGIN
      ),
      { maxLength: 10 }
    )
    .map((parts) => parts.join(''))
)

describe('safeRedirect', () => {
  it('always answers a path of this origin that is not a sign-in page, and answers it again unchanged', async () => {
    await fc.assert(
      fc.property(candidates, (candidate) => {
        const path = safeRedirect(candidate)
        const url = new URL(path, ORIGIN)

        expect(path).toMatch(/^\/(?!\/)/u)
        expect(url.origin).toBe(ORIGIN)
        expect(['/login', '/setup']).not.toContain(url.pathname)
        expect(safeRedirect(path)).toBe(path)
      }),
      { numRuns: 500 }
    )
  })
})

type SearchParser = (search: Record<string, unknown>) => Record<string, unknown>

const router = createAppRouter({ restoreSession: () => Promise.resolve(false) })

const parserOf = (id: '/login' | '/confirm-email'): SearchParser =>
  router.routesById[id].options.validateSearch as unknown as SearchParser

/** A query string as the router hands it over: the keys the page reads and others, holding any value. */
const searches = fc
  .tuple(
    fc.dictionary(fc.string(), fc.anything()),
    fc.record(
      {
        redirect: fc.oneof(fc.string(), fc.anything()),
        signout: fc.oneof(fc.constant('unconfirmed'), fc.anything()),
        token: fc.oneof(fc.string(), fc.anything())
      },
      { requiredKeys: [] }
    )
  )
  .map(([others, known]): Record<string, unknown> => ({ ...others, ...known }))

describe('the search parameters of the public pages', () => {
  it('of the sign-in page keep a text to go back to and the one known flag, and nothing else', async () => {
    const parse = parserOf('/login')

    await fc.assert(
      fc.property(searches, (search) => {
        const read = parse(search)

        expect(Object.keys(read).filter((key) => key !== 'redirect' && key !== 'signout')).toEqual([])
        expect(read.redirect).toBe(typeof search.redirect === 'string' ? search.redirect : undefined)
        expect(read.signout).toBe(search.signout === 'unconfirmed' ? 'unconfirmed' : undefined)
        expect(parse(read)).toEqual(read)
      })
    )
  })

  it('of the mailed link keep a token that is a text with something in it, as it is, or none', async () => {
    const parse = parserOf('/confirm-email')

    await fc.assert(
      fc.property(searches, (search) => {
        const read = parse(search)

        expect(Object.keys(read).filter((key) => key !== 'token')).toEqual([])
        expect(read.token).toBe(typeof search.token === 'string' && search.token !== '' ? search.token : undefined)
        expect(parse(read)).toEqual(read)
      })
    )
  })
})

describe('a choice read from a text', () => {
  it('is one of the known names or the empty answer', async () => {
    await fc.assert(
      fc.property(fc.oneof(fc.string(), fc.constantFrom(...ENGINES, ...ENVIRONMENTS, 'postgres', '__proto__')), (text) => {
        expect(['', ...ENGINES]).toContain(engineOf(text))
        expect(['', ...ENVIRONMENTS]).toContain(environmentOf(text))

        const engine = engineBySlug(text)

        if (engine !== undefined) expect(engine.toLowerCase()).toBe(text)
      })
    )
  })
})

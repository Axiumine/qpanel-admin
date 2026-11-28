import { describe, expect, it } from 'vitest'

import { EMPTY_CLIENT } from '@/clients/form'
import { clientSchema, LEGAL_NAME_MAX, NOTE_BODY_MAX, noteSchema } from '@/clients/schemas'

/** A form with only the legal name filled in, and `overrides` on top. */
const parse = (overrides: Record<string, string> = {}) =>
  clientSchema.safeParse({ ...EMPTY_CLIENT, legalName: 'Acme', ...overrides })

const messagesOf = (result: ReturnType<typeof parse>) => result.error?.issues.map((issue) => [issue.path[0], issue.message])

/** An email address of exactly `length` characters. */
const emailOf = (length: number) => `${'a'.repeat(length - '@example.test'.length)}@example.test`

describe('clientSchema', () => {
  it('needs only the legal name, and gives null for every field left blank', () => {
    const result = parse()

    expect(result.data).toEqual({
      ...Object.fromEntries(Object.keys(EMPTY_CLIENT).map((name) => [name, null])),
      legalName: 'Acme'
    })
  })

  it('trims every text', () => {
    expect(parse({ legalName: '  Acme S.r.l.  ', tradingName: '  Acme  ', city: ' Roma ' }).data).toMatchObject({
      legalName: 'Acme S.r.l.',
      tradingName: 'Acme',
      city: 'Roma'
    })
  })

  it('reads a field of only spaces as blank', () => {
    expect(parse({ tradingName: '   ', email: '  ', countryCode: ' ', iban: ' ' }).data).toMatchObject({
      tradingName: null,
      email: null,
      countryCode: null,
      iban: null
    })
  })

  describe('the legal name', () => {
    it('is required', () => {
      expect(messagesOf(parse({ legalName: '   ' }))).toEqual([['legalName', 'Enter the legal name.']])
    })

    it('has 200 characters at most', () => {
      expect(LEGAL_NAME_MAX).toBe(200)
      expect(parse({ legalName: 'n'.repeat(200) }).success).toBe(true)
      expect(messagesOf(parse({ legalName: 'n'.repeat(201) }))).toEqual([['legalName', 'Use at most 200 characters.']])
    })
  })

  // The caps of the service's columns (`CLIENT_FIELDS` in its `src/modules/client/fields.mts`): each is accepted at its cap and
  // refused one character past it.
  describe.each([
    ['tradingName', 200],
    ['vatNumber', 32],
    ['taxCode', 32],
    ['addressLine', 200],
    ['postalCode', 20],
    ['city', 100],
    ['province', 100],
    ['phone', 40],
    ['contactName', 200],
    ['contactPhone', 40],
    ['sdiCode', 16],
    ['billingAddressLine', 200],
    ['billingPostalCode', 20],
    ['billingCity', 100],
    ['billingProvince', 100]
  ])('the text %s', (name, max) => {
    it(`accepts ${String(max)} characters and refuses ${String(max + 1)}`, () => {
      expect(parse({ [name]: 'x'.repeat(max) }).data).toMatchObject({ [name]: 'x'.repeat(max) })
      expect(messagesOf(parse({ [name]: 'x'.repeat(max + 1) }))).toEqual([[name, `Use at most ${String(max)} characters.`]])
    })
  })

  describe.each(['email', 'pec', 'billingEmail', 'contactEmail'])('the email %s', (name) => {
    it('is trimmed and written in lower case', () => {
      expect(parse({ [name]: '  Info@Acme.EXAMPLE.test ' }).data).toMatchObject({ [name]: 'info@acme.example.test' })
    })

    it.each(['info', 'info@', '@acme.test', 'info@acme', 'info@@acme.test', 'in fo@acme.test', 'info@acme .test'])(
      'refuses %s',
      (address) => {
        expect(messagesOf(parse({ [name]: address }))).toEqual([[name, 'Enter a valid email address.']])
      }
    )

    it('has 254 characters at most', () => {
      expect(parse({ [name]: emailOf(254) }).success).toBe(true)
      expect(messagesOf(parse({ [name]: emailOf(255) }))).toEqual([[name, 'Enter a valid email address.']])
    })
  })

  describe.each(['countryCode', 'billingCountryCode'])('the country code %s', (name) => {
    it('is two letters, written in upper case', () => {
      expect(parse({ [name]: 'it' }).data).toMatchObject({ [name]: 'IT' })
      expect(parse({ [name]: ' De ' }).data).toMatchObject({ [name]: 'DE' })
    })

    it.each(['I', 'ITA', 'I1', '1T', '1IT', 'IT1', 'I T', 'ÀÉ', '--'])('refuses %s', (code) => {
      expect(messagesOf(parse({ [name]: code }))).toEqual([[name, 'Enter a two-letter country code, such as IT.']])
    })
  })

  describe('the IBAN', () => {
    it('is written without spaces, in upper case', () => {
      expect(parse({ iban: 'it60 x054 2811 1010 0000 0123 456' }).data).toMatchObject({ iban: 'IT60X0542811101000000123456' })
    })

    it('is refused when it fails the check, and the sentence is the same for every way of being wrong', () => {
      for (const iban of ['IT61X0542811101000000123456', 'hello', '1234', 'IT60']) {
        expect(messagesOf(parse({ iban }))).toEqual([['iban', 'Enter a valid IBAN.']])
      }
    })

    // 64 characters is the service's cap on what is typed, spaces included, before the number is read.
    it('has 64 characters at most as typed, spaces included', () => {
      const iban = 'XX44123456789012345678901234567890'
      const spaced = (spaces: number) => `${iban.slice(0, spaces)}${' '.repeat(spaces)}${iban.slice(spaces)}`

      expect(spaced(30)).toHaveLength(64)
      expect(parse({ iban: spaced(30) }).data).toMatchObject({ iban })
      expect(messagesOf(parse({ iban: `${iban.slice(0, 30)}${' '.repeat(31)}${iban.slice(30)}` }))).toEqual([
        ['iban', 'Enter a valid IBAN.']
      ])
    })
  })

  it('reports every field that is wrong, each beside its own field', () => {
    expect(messagesOf(parse({ legalName: '', email: 'x', countryCode: 'x', iban: 'x', city: 'c'.repeat(101) }))).toEqual([
      ['legalName', 'Enter the legal name.'],
      ['city', 'Use at most 100 characters.'],
      ['countryCode', 'Enter a two-letter country code, such as IT.'],
      ['email', 'Enter a valid email address.'],
      ['iban', 'Enter a valid IBAN.']
    ])
  })
})

describe('noteSchema', () => {
  const body = (text: string) => noteSchema.safeParse({ body: text })

  it('trims the body', () => {
    expect(body('  Called the client.  ').data).toEqual({ body: 'Called the client.' })
  })

  it('wants something written', () => {
    expect(body('   ').error?.issues.map((issue) => issue.message)).toEqual(['Write something first.'])
    expect(body('').success).toBe(false)
    expect(body('x').success).toBe(true)
  })

  it('has 10000 characters at most, once trimmed', () => {
    expect(NOTE_BODY_MAX).toBe(10_000)
    expect(body('n'.repeat(10_000)).success).toBe(true)
    expect(body(`  ${'n'.repeat(10_000)}  `).success).toBe(true)
    expect(body('n'.repeat(10_001)).error?.issues.map((issue) => issue.message)).toEqual(['A note is at most 10000 characters.'])
  })

  it('keeps the line breaks inside the note', () => {
    expect(body('first\n\nsecond').data).toEqual({ body: 'first\n\nsecond' })
  })
})

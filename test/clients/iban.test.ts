import { describe, expect, it } from 'vitest'

import { normalizeIban } from '@/clients/iban'

describe('normalizeIban', () => {
  it.each([
    ['Italy', 'IT60X0542811101000000123456'],
    ['the United Kingdom', 'GB82WEST12345698765432'],
    ['Germany', 'DE89370400440532013000'],
    ['France', 'FR1420041010050500013M02606'],
    ['the Netherlands', 'NL91ABNA0417164300'],
    ['Spain', 'ES9121000418450200051332']
  ])('accepts a real IBAN of %s as it is', (_country, iban) => {
    expect(normalizeIban(iban)).toBe(iban)
  })

  it('takes the spaces out, whatever kind, and writes it in upper case', () => {
    expect(normalizeIban('it60 x054 2811 1010 0000 0123 456')).toBe('IT60X0542811101000000123456')
    expect(normalizeIban(' IT60\tX0542811101000000123456\n')).toBe('IT60X0542811101000000123456')
    expect(normalizeIban('GB82 WEST 1234 5698 7654 32')).toBe('GB82WEST12345698765432')
  })

  it('refuses a number that fails the mod-97 check', () => {
    expect(normalizeIban('IT61X0542811101000000123456')).toBeNull()
    expect(normalizeIban('IT60X0542811101000000123457')).toBeNull()
    expect(normalizeIban('IT60X0542811101000000123465')).toBeNull()
    expect(normalizeIban('GB82WEST12345698765433')).toBeNull()
  })

  it('reads a letter as its number in the check: moving the country code to the end matters', () => {
    // The same characters in another order are another number.
    expect(normalizeIban('60ITX0542811101000000123456')).toBeNull()
    expect(normalizeIban('X0542811101000000123456IT60')).toBeNull()
  })

  // These four pass the mod-97 check and are refused for their length alone: the shape wants 15 to 34 characters.
  it.each([
    ['14 characters', 'XX361234567890', null],
    ['15 characters', 'XX0812345678901', 'XX0812345678901'],
    ['34 characters', 'XX44123456789012345678901234567890', 'XX44123456789012345678901234567890'],
    ['35 characters', 'XX881234567890123456789012345678901', null]
  ])('holds the length to 15 to 34 characters: %s', (_label, iban, expected) => {
    expect(normalizeIban(iban)).toBe(expected)
  })

  // `0IT03X0542811101000000123456` passes the mod-97 check and ends like an IBAN: only the start of it, a digit before the
  // country letters, makes it one that is not.
  it('refuses text before the country code, even when the whole of it passes the check', () => {
    expect(normalizeIban('0IT03X0542811101000000123456')).toBeNull()
    expect(normalizeIban('IT03X0542811101000000123456')).toBeNull()
  })

  it.each([
    ['nothing', ''],
    ['only spaces', '   '],
    ['no country letters', '1260X0542811101000000123456'],
    ['one country letter', 'I60X0542811101000000123456'],
    ['letters for the check digits', 'ITAAX0542811101000000123456'],
    ['a symbol inside', 'IT60X0542811101000-00123456'],
    ['a trailing letter that is not part of it', 'IT60X0542811101000000123456!']
  ])('refuses %s', (_label, raw) => {
    expect(normalizeIban(raw)).toBeNull()
  })
})

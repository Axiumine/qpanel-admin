import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { normalizeIban } from '@/clients/iban'

/** An IBAN with the check digits ISO 7064 gives this country and account. */
const iban = fc.tuple(fc.stringMatching(/^[A-Z]{2}$/u), fc.stringMatching(/^[A-Z0-9]{11,30}$/u)).map(([country, account]) => {
  const digits = [...account, ...country, '0', '0'].map((character) => parseInt(character, 36)).join('')

  return `${country}${String(98n - (BigInt(digits) % 97n)).padStart(2, '0')}${account}`
})

describe('IBANs', () => {
  it('are taken with any spacing and case, and kept without spaces in upper case', async () => {
    await fc.assert(
      fc.property(iban, fc.nat(33), (value, at) => {
        const spaced = `${value.slice(0, at)} ${value.slice(at).toLowerCase()} `

        expect(normalizeIban(spaced)).toBe(value)
      })
    )
  })

  it('are refused with any one digit or letter mistyped for another of its kind', async () => {
    await fc.assert(
      fc.property(iban, fc.nat(), fc.integer({ min: 1, max: 9 }), (value, position, step) => {
        const at = position % value.length
        const kind = /\d/u.test(value[at]!) ? '0123456789' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
        const wrong = kind[(kind.indexOf(value[at]!) + step) % kind.length]!

        expect(normalizeIban(`${value.slice(0, at)}${wrong}${value.slice(at + 1)}`)).toBeNull()
      })
    )
  })

  it('are null or the compact upper case form for any text', async () => {
    await fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 50 }), (text) => {
        const read = normalizeIban(text)

        if (read !== null) expect(read).toBe(text.replace(/\s/gu, '').toUpperCase())
      })
    )
  })
})

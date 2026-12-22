import { describe, expect, it } from 'vitest'

import { italianWarnings, SDI_CODE_WARNING, TAX_CODE_WARNING, VAT_NUMBER_WARNING } from '@/clients/italian'

// Made-up values that pass the check digit and the check letter.
const GOOD = { countryCode: 'IT', vatNumber: '12345678903', taxCode: 'RSSMRA80A01H501U', sdiCode: 'ABC1234' }
const BAD = { countryCode: 'IT', vatNumber: '12345678901', taxCode: 'RSSMRA80A01H501A', sdiCode: 'ABC123' }
const NONE = { vatNumber: undefined, taxCode: undefined, sdiCode: undefined }
const ALL = { vatNumber: VAT_NUMBER_WARNING, taxCode: TAX_CODE_WARNING, sdiCode: SDI_CODE_WARNING }

describe('italianWarnings', () => {
  it('says nothing of codes that pass, spaces around them ignored', () => {
    expect(italianWarnings(GOOD)).toStrictEqual(NONE)
    expect(
      italianWarnings({ countryCode: 'IT', vatNumber: ' 12345678903 ', taxCode: ' 12345678903', sdiCode: 'abc1234 ' })
    ).toStrictEqual(NONE)
  })

  it('says what is wrong with each code of a client in Italy, the country typed in any case', () => {
    expect(italianWarnings(BAD)).toStrictEqual(ALL)
    expect(italianWarnings({ ...BAD, countryCode: ' it ' })).toStrictEqual(ALL)
  })

  it.each(['', 'FR', 'ITA'])('says nothing for the country %j', (countryCode) => {
    expect(italianWarnings({ ...BAD, countryCode })).toStrictEqual(NONE)
  })

  it('says nothing of an empty field', () => {
    expect(italianWarnings({ countryCode: 'IT', vatNumber: '', taxCode: '  ', sdiCode: '' })).toStrictEqual(NONE)
  })

  it('has these sentences', () => {
    expect(ALL).toStrictEqual({
      vatNumber: 'This is not a valid Italian VAT number (partita IVA): 11 digits with a check digit, without IT.',
      taxCode: 'This is not a valid Italian tax code (codice fiscale): 16 characters, or the 11 digits of a company.',
      sdiCode: 'This is not a 7-character SDI code. A public office has a code of 6.'
    })
  })
})

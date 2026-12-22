import { isValidCodiceFiscale, isValidPartitaIva, isValidSdiCode } from '@axiumine/qpanel-common/catalogues/italian'

import type { ClientFieldName } from '@/clients/fields'

export const VAT_NUMBER_WARNING =
  'This is not a valid Italian VAT number (partita IVA): 11 digits with a check digit, without IT.'
export const TAX_CODE_WARNING =
  'This is not a valid Italian tax code (codice fiscale): 16 characters, or the 11 digits of a company.'
export const SDI_CODE_WARNING = 'This is not a 7-character SDI code. A public office has a code of 6.'

/** What is typed in the fields the Italian rules read. */
export interface ItalianFields {
  readonly countryCode: string
  readonly vatNumber: string
  readonly taxCode: string
  readonly sdiCode: string
}

/**
 * What looks wrong in the Italian codes of a client whose country is IT, field by field. A warning and never a refusal: the service takes
 * any text, and the admin may know better (a code of a public office, a record copied as it is). The rules are qpanel-common's.
 */
export const italianWarnings = ({
  countryCode,
  vatNumber,
  taxCode,
  sdiCode
}: ItalianFields): Partial<Record<ClientFieldName, string | undefined>> => {
  const italian = countryCode.trim().toUpperCase() === 'IT'
  const warning = (typed: string, isValid: (value: string) => boolean, sentence: string) => {
    const value = typed.trim()

    return italian && value !== '' && !isValid(value) ? sentence : undefined
  }

  return {
    vatNumber: warning(vatNumber, isValidPartitaIva, VAT_NUMBER_WARNING),
    taxCode: warning(taxCode, isValidCodiceFiscale, TAX_CODE_WARNING),
    sdiCode: warning(sdiCode, isValidSdiCode, SDI_CODE_WARNING)
  }
}

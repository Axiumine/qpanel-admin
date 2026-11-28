/** Two letters, two check digits, and 11 to 30 more characters (ISO 13616); spaces are taken out before this is asked. */
const SHAPE = /^[A-Za-z]{2}[0-9]{2}[A-Za-z0-9]{11,30}$/u

/**
 * An IBAN in its electronic form (spaces removed, upper case), or `null` when `raw` is not one: the shape of ISO 13616 and the mod-97 check
 * of ISO 7064. The length of each country's own IBAN is not checked, as the service does not check it: the mod-97 check is what catches a
 * typing mistake, and a foreign client may bank anywhere. The same function as the service's, so the form refuses nothing the service would
 * take and takes nothing it would refuse.
 */
export const normalizeIban = (raw: string): string | null => {
  const compact = raw.replace(/\s/gu, '')

  if (!SHAPE.test(compact)) return null

  const iban = compact.toUpperCase()
  // Move the first four characters to the end and read every letter as its number (A is 10, Z is 35): the result must be 1 mod 97.
  const digits = [...iban.slice(4), ...iban.slice(0, 4)].map((character) => parseInt(character, 36)).join('')

  return BigInt(digits) % 97n === 1n ? iban : null
}

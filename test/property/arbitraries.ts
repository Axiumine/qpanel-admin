import * as fc from 'fast-check'

/** Values the property tests of more than one file are made from. */

/** One label of a host name in lower case: letters, digits and inner hyphens, 1 to 63 of them, not read as punycode. */
export const label = fc.stringMatching(/^[a-z0-9]([a-z0-9-]{0,12}[a-z0-9])?$/u).filter((text) => !text.startsWith('xn--'))

/** A last label that no parser reads as a number. */
const topLabel = fc.stringMatching(/^[a-wyz][a-z]{1,8}$/u)

/** A domain name as the service stores an ASCII one. */
export const domainName = fc.tuple(fc.array(label, { minLength: 1, maxLength: 3 }), topLabel).map(([labels, top]) => {
  return [...labels, top].join('.')
})

export const ipv4 = fc.ipV4()
export const ipv6 = fc.ipV6().map((address) => address.toLowerCase())

/** A server's host in the form the service stores it. */
export const hostName = fc.oneof(domainName, ipv4, ipv6)

export const port = fc.integer({ min: 1, max: 65_535 })

/** What a label can be typed with: mostly letters of several scripts that parsers rewrite, sometimes what makes a label wrong. */
const typedLabel = fc
  .array(
    fc.oneof(
      { weight: 12, arbitrary: fc.constantFrom('a', 'Z', 'ü', 'É', 'ß', 'ς', '日', 'ﬁ', 'ａ', 'İ') },
      { weight: 1, arbitrary: fc.constantFrom('1', '0x', 'xn--', '-', '①', 'Ⅳ', '\u0301') }
    ),
    { minLength: 1, maxLength: 4 }
  )
  .map((parts) => parts.join(''))

/** A name a person typed: labels with dots between them, any text, or labels broken by what ends a host in an address. */
export const typedName = fc.oneof(
  { weight: 3, arbitrary: fc.array(typedLabel, { minLength: 2, maxLength: 4 }).map((labels) => labels.join('.')) },
  { weight: 1, arbitrary: fc.string({ unit: 'grapheme', maxLength: 30 }) },
  {
    weight: 1,
    arbitrary: fc
      .array(fc.oneof(typedLabel, fc.constantFrom('.', '..', ' ', '%41', '/', '@', ':', '[', ']', '\u00AD')), { maxLength: 8 })
      .map((parts) => parts.join(''))
  }
)

/** A text with something in it that has no space at either end, of at most `max` characters. */
export const trimmed = (max: number) =>
  fc
    .string({ minLength: 1, maxLength: Math.min(max, 20) })
    .map((text) => text.trim())
    .filter((text) => text !== '')

/**
 * The service's reading of a domain name and of a subdomain label (its `src/input/dns.mts`), so that the form can say what is wrong
 * beside the field. The service reads them again, and where the two could differ the service wins: one rule is not here, a label that
 * starts with `xn--` must also be punycode that decodes to something else, because a browser has no punycode decoder to ask.
 */

/** The longest name, a domain's or a subdomain's whole FQDN, in the A-label form without the final dot (RFC 1035). */
export const FQDN_MAX = 253

/**
 * What a person may type: letters, digits and combining marks of any script, the dot and the hyphen. Anything else is refused before
 * the conversion, because the URL host parser would otherwise quietly rewrite it: `%41` becomes `A`, a soft hyphen disappears, `/` and
 * `?` cut the name short.
 */
const TYPED = /^[\p{L}\p{N}\p{M}.-]+$/u

/** A label of the A-label form: 1 to 63 octets of lower-case letters, digits and hyphens, never a hyphen at either end. */
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u

const ALL_DIGITS = /^\d+$/u

/**
 * The A-label form of a text, as the URL host parser writes it (what Node's `domainToASCII` is): lower case, IDN labels as punycode.
 * `null` when the parser refuses the host: a name that ends in a number (`example.123`), a label that starts with a combining mark.
 */
const toAscii = (text: string): string | null => URL.parse(`http://${text}`)?.hostname ?? null

/**
 * The A-label form of a domain name a person typed (a U-label such as `müller.de` or an A-label), or `null` when it is not a name
 * qPanel stores: at least two labels, each one a valid label, no longer than 253 octets, the last label not all digits (which also
 * keeps an IP address, `127.1` included, out). One final dot is accepted and dropped. The caller trims the text first.
 */
export const normalizeDomainName = (raw: string): string | null => {
  if (!TYPED.test(raw)) return null

  const ascii = toAscii(raw)

  if (ascii === null) return null

  const name = ascii.endsWith('.') ? ascii.slice(0, -1) : ascii
  const labels = name.split('.')

  return name.length <= FQDN_MAX &&
    labels.length >= 2 &&
    labels.every((label) => LABEL.test(label)) &&
    !ALL_DIGITS.test(name.slice(name.lastIndexOf('.') + 1))
    ? name
    : null
}

/**
 * The label of a subdomain (`staging`, `api.staging`, or an IDN such as `müller`) in the A-label form, or `null` when it is not one:
 * every label valid, lower case, and the FQDN it makes with `domainName` (an A-label already) at most 253 octets. The conversion runs
 * on the whole FQDN and takes the label back: a lone numeric label such as `1` would be read as an IP address, which a name that ends
 * in a domain never is.
 */
export const normalizeSubdomainLabel = (raw: string, domainName: string): string | null => {
  if (!TYPED.test(raw)) return null

  const fqdn = toAscii(`${raw}.${domainName}`)

  if (fqdn === null) return null

  const label = fqdn.slice(0, -(domainName.length + 1))

  return fqdn.length <= FQDN_MAX && label.split('.').every((part) => LABEL.test(part)) ? label : null
}

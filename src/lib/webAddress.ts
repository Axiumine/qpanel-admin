/**
 * An absolute `http` or `https` address. Anything else would be a link that runs script (`javascript:`) or goes nowhere in a browser
 * (`mailto:`, `ssh://`, `git@host:path`). A form checks an address with it where only a web address will do. A page makes no link
 * of what the service answered with this alone, but with `webHref`: a row written some other way must not become a script.
 */
export const isWebAddress = (text: string): boolean => {
  const url = URL.parse(text)

  return url !== null && (url.protocol === 'http:' || url.protocol === 'https:')
}

/**
 * Where a link may go for a stored address: an absolute `http` or `https` one with no user name or password, spelled as the URL parser
 * spells it, or `null`. ⚠️ A link takes this and never the stored text: what was parsed is what the browser opens.
 */
export const webHref = (text: string): string | null => {
  if (!isWebAddress(text)) return null

  const url = new URL(text)

  return url.username === '' && url.password === '' ? url.href : null
}

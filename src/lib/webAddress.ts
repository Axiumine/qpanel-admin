/**
 * An absolute `http` or `https` address. Anything else would be a link that runs script (`javascript:`) or goes nowhere in a browser
 * (`mailto:`, `ssh://`, `git@host:path`). A form checks an address with it where only a web address will do, and a page asks it before
 * it makes a link of what the service answered: a row written some other way must not become a script.
 */
export const isWebAddress = (text: string): boolean => {
  const url = URL.parse(text)

  return url !== null && (url.protocol === 'http:' || url.protocol === 'https:')
}

/**
 * Whose conventions numbers, money, dates and times are written with, and read in a price field: the browser's, in the order the admin
 * ranks its languages. The words of the app stay English.
 */

/** A tag `Intl` can take. Some browsers report one it refuses (`en-US@posix`), which would stop the page at the first number. */
const isTag = (tag: string): boolean => {
  try {
    Intl.getCanonicalLocales(tag)
  } catch {
    return false
  }

  return true
}

/** The browser's locales, most wanted first. Asked each time, never kept: with none that can be used, `Intl` picks its own. */
export const locales = (): string[] => navigator.languages.filter(isTag)

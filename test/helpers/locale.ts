import { vi } from 'vitest'

/** Makes the browser ask for these locales, most wanted first, until the test ends (`restoreMocks`). */
export const stubLocale = (...locales: string[]): void => {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(locales)
}

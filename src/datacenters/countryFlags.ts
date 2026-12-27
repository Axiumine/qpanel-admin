import { iso1A2Code } from '@rapideditor/country-coder'

import { FLAG_FILES } from '../../assets/countryFlagFiles'

const COUNTRY_NAMES = new Intl.DisplayNames('en', { type: 'region' })

export interface CountryFlagImage {
  readonly country: string
  readonly src: string
}

/**
 * The flag of the country a point is in, told from the coordinates alone (nothing is asked of any server): `undefined` at sea, and
 * for a territory with no flag.
 */
export const flagAt = (latitude: number, longitude: number): CountryFlagImage | undefined => {
  const code = iso1A2Code([longitude, latitude])

  if (code === null) return undefined

  const src = FLAG_FILES[`/node_modules/flag-icons/flags/4x3/${code.toLowerCase()}.svg`]

  return src === undefined ? undefined : { country: COUNTRY_NAMES.of(code) as string, src }
}

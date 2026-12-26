import { iso1A2Code } from '@rapideditor/country-coder'
import { describe, expect, it, vi } from 'vitest'

import { flagAt } from '@/datacenters/countryFlags'

vi.mock('@rapideditor/country-coder', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@rapideditor/country-coder')>()

  return { ...actual, iso1A2Code: vi.fn(actual.iso1A2Code) }
})

describe('flagAt', () => {
  it.each([
    [41.9, 12.5, 'Italy', 'it'],
    [50.48, 12.37, 'Germany', 'de'],
    [1.35, 103.82, 'Singapore', 'sg'],
    [-33.87, 151.21, 'Australia', 'au']
  ])('gives the flag of the country at %s, %s', (latitude, longitude, country, code) => {
    const flag = flagAt(latitude, longitude)

    expect(flag?.country).toBe(country)
    expect(flag?.src).toContain(`/flags/4x3/${code}.svg`)
  })

  it('has no flag at sea', () => {
    expect(flagAt(30, -45)).toBeUndefined()
  })

  it('has no flag for a territory that none was drawn for', () => {
    vi.mocked(iso1A2Code).mockReturnValueOnce('ZZ')

    expect(flagAt(41.9, 12.5)).toBeUndefined()
  })
})

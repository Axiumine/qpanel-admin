import { describe, expect, it } from 'vitest'

import { PASSWORD_MAX_BYTES } from '@/accounts/schemas'
import { datacenterProviderSchema } from '@/datacenters/providerSchemas'

const provider = (overrides: Record<string, unknown> = {}) =>
  datacenterProviderSchema.safeParse({
    name: 'OVH',
    websiteUrl: '',
    username: '',
    password: '',
    ownColor: false,
    color: '#2563eb',
    ...overrides
  })

const sentencesOf = (result: ReturnType<typeof provider>) => result.error?.issues.map((issue) => issue.message)

describe('datacenterProviderSchema', () => {
  it('takes a password of exactly 64 KB, counted in bytes, and refuses one byte more', () => {
    expect(PASSWORD_MAX_BYTES).toBe(65_536)
    expect(provider({ password: 'x'.repeat(65_536) }).success).toBe(true)
    expect(provider({ password: 'é'.repeat(32_768) }).success).toBe(true)
    expect(sentencesOf(provider({ password: 'x'.repeat(65_537) }))).toEqual(['The password is at most 64 KB.'])
    expect(sentencesOf(provider({ password: `x${'é'.repeat(32_768)}` }))).toEqual(['The password is at most 64 KB.'])
  })

  it('sends the name and the website without the blanks around them, and no website for blanks alone', () => {
    expect(provider({ name: '  OVH  ', websiteUrl: '  https://ovh.example  ' }).data).toMatchObject({
      name: 'OVH',
      websiteUrl: 'https://ovh.example'
    })
    expect(provider({ websiteUrl: '   ' }).data?.websiteUrl).toBeNull()
  })

  it('has a color only when the provider has its own', () => {
    expect(provider().data?.color).toBeNull()
    expect(provider({ ownColor: true, color: '#ff8800' }).data?.color).toBe('#ff8800')
    expect(provider({ color: 'not a color' }).data?.color).toBeNull()
  })

  it.each([
    ['#FF8800', '#ff8800'],
    ['ff8800', '#ff8800'],
    ['  #ff8800  ', '#ff8800'],
    ['#f80', '#ff8800'],
    ['F80', '#ff8800']
  ])('takes the pasted hex color %j as %s', (typed, color) => {
    expect(provider({ ownColor: true, color: typed }).data?.color).toBe(color)
  })

  it.each(['', '#', '#ff88', '#ff880', '#ff88000', '##ff8800', 'x#ff8800', '#ff8800x', '#gg8800', 'rgb(255, 136, 0)'])(
    'refuses %j as a color',
    (typed) => {
      expect(sentencesOf(provider({ ownColor: true, color: typed }))).toEqual(['Enter a hex color, such as #2563eb.'])
    }
  )

  it('refuses a color as a custom issue of the color field', () => {
    expect(provider({ ownColor: true, color: 'nope' }).error?.issues).toMatchObject([{ code: 'custom', path: ['color'] }])
  })

  it.each([
    ['a blank name', { name: ' ' }, 'Enter the provider name.'],
    ['a name over 100 characters', { name: 'x'.repeat(101) }, 'The name is at most 100 characters.'],
    ['an address that is not http', { websiteUrl: 'ftp://x.example' }, 'Enter an address that starts with http:// or https://.'],
    [
      'an address over 2048 characters',
      { websiteUrl: `https://${'x'.repeat(2041)}` },
      'The address is at most 2048 characters.'
    ],
    ['a username over 128 characters', { username: 'x'.repeat(129) }, 'Use at most 128 characters.']
  ])('refuses %s in its own words', (_what, overrides, sentence) => {
    expect(sentencesOf(provider(overrides))).toEqual([sentence])
  })
})

import { describe, expect, it } from 'vitest'

import { REGISTRAR_NAME_MAX, REGISTRAR_WEBSITE_URL_MAX, registrarSchema } from '@/registrars/schemas'

const parse = (name: string, websiteUrl: string) => registrarSchema.safeParse({ name, websiteUrl })

describe('the limits of a registrar', () => {
  it('are the service’s', () => {
    expect(REGISTRAR_NAME_MAX).toBe(100)
    expect(REGISTRAR_WEBSITE_URL_MAX).toBe(2048)
  })
})

describe('registrarSchema', () => {
  it('trims both fields', () => {
    expect(parse('  Gandi  ', '  https://gandi.example.test  ').data).toEqual({
      name: 'Gandi',
      websiteUrl: 'https://gandi.example.test'
    })
  })

  it('reads a blank website as none', () => {
    expect(parse('Gandi', '').data).toEqual({ name: 'Gandi', websiteUrl: null })
    expect(parse('Gandi', '   ').data).toEqual({ name: 'Gandi', websiteUrl: null })
  })

  it('needs a name', () => {
    const result = parse('   ', '')

    expect(result.success).toBe(false)
    expect(result.error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([['name', 'Enter the registrar name.']])
  })

  it('accepts a name of 100 characters and refuses 101', () => {
    expect(parse('n'.repeat(100), '').success).toBe(true)

    const result = parse('n'.repeat(101), '')
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(['The name is at most 100 characters.'])
  })

  it.each(['http://gandi.example.test', 'https://gandi.example.test/path?q=1#top', 'HTTPS://GANDI.EXAMPLE.TEST'])(
    'accepts the web address %s',
    (address) => {
      expect(parse('Gandi', address).success).toBe(true)
    }
  )

  it.each([
    'gandi.example.test',
    'javascript:alert(1)',
    'data:text/html,<p>',
    'ftp://gandi.example.test',
    'mailto:someone@example.test',
    '//gandi.example.test',
    'https://'
  ])('refuses %s as a website', (address) => {
    const result = parse('Gandi', address)

    expect(result.error?.issues.map((issue) => [issue.path[0], issue.message])).toEqual([
      ['websiteUrl', 'Enter an address that starts with http:// or https://.']
    ])
  })

  it('accepts a website of 2048 characters and refuses 2049', () => {
    const address = (length: number) => `https://example.test/${'p'.repeat(length - 'https://example.test/'.length)}`

    expect(parse('Gandi', address(2048)).success).toBe(true)
    expect(parse('Gandi', address(2049)).error?.issues.map((issue) => issue.message)).toEqual([
      'The address is at most 2048 characters.'
    ])
  })
})

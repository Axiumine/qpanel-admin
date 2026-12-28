import { describe, expect, it } from 'vitest'

import { NOTE_BODY_MAX } from '@/clients/schemas'
import { EMPTY_DOMAIN, EMPTY_SERVICE, EMPTY_SUBDOMAIN } from '@/domains/form'
import {
  domainSchema,
  isCalendarDate,
  lanDomainSchema,
  PAYMENT_TERMS_MAX,
  PORT_MAX,
  priceHint,
  REPOSITORY_URL_MESSAGE,
  SERVICE_NAME_MAX,
  SERVICE_URL_MESSAGE,
  SERVICE_VERSION_MESSAGE,
  serviceSchema,
  subdomainSchema
} from '@/domains/schemas'

import { stubLocale } from '../helpers/locale'

const VALID_DOMAIN = {
  ...EMPTY_DOMAIN,
  name: 'example.com',
  idRegistrar: 'reg-1',
  idClient: 'cli-1',
  expiresOn: '2027-03-15',
  price: '12.50'
}

const domain = (overrides: Record<string, unknown> = {}) => domainSchema.safeParse({ ...VALID_DOMAIN, ...overrides })

/** Each issue as `[field, message]`. */
const issuesOf = (result: { error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path[0], issue.message])

describe('isCalendarDate', () => {
  it.each(['2027-03-15', '2028-02-29', '1000-01-01', '9999-12-31', '2026-12-31', '2026-01-01'])('accepts %s', (text) => {
    expect(isCalendarDate(text)).toBe(true)
  })

  it.each([
    ['nothing', ''],
    ['a day that month has not', '2026-02-30'],
    ['a leap day in a year that has none', '2026-02-29'],
    ['a month 13', '2026-13-01'],
    ['a month 00', '2026-00-10'],
    ['a day 00', '2026-01-00'],
    ['a day 32', '2026-01-32'],
    ['a year before 1000', '0999-01-01'],
    ['a year 0000', '0000-01-01'],
    ['no leading zeros', '2026-1-1'],
    ['slashes', '2026/01/01'],
    ['a time after it', '2026-01-01T00:00'],
    ['text before it', 'x2026-01-01'],
    ['text after it', '2026-01-01x'],
    ['the order day first', '15-03-2027']
  ])('refuses %s', (_label, text) => {
    expect(isCalendarDate(text)).toBe(false)
  })
})

describe('domainSchema', () => {
  it('turns a form into what createDomain takes: the name as its A-label, the price in cents, the terms as a number', () => {
    expect(
      domain({ name: '  Müller.de  ', price: '1234.5', paymentTermsDays: '45', autoRenew: true, notes: '  keep  ' }).data
    ).toEqual({
      name: 'xn--mller-kva.de',
      idRegistrar: 'reg-1',
      idClient: 'cli-1',
      expiresOn: '2027-03-15',
      priceCents: 123_450,
      invoiceFrequency: 'ANNUAL',
      paymentTermsDays: 45,
      autoRenew: true,
      notes: 'keep'
    })
  })

  it('reads a blank note as null', () => {
    expect(domain({ notes: '   ' }).data).toMatchObject({ notes: null })
  })

  it('holds the notes to 10000 characters', () => {
    expect(domain({ notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(domain({ notes: 'n'.repeat(10_001) }))).toEqual([['notes', 'Use at most 10000 characters.']])
  })

  it('asks for the name, and says what it wants when the name is not one', () => {
    expect(issuesOf(domain({ name: '   ' }))).toEqual([['name', 'Enter the domain name.']])
    expect(issuesOf(domain({ name: 'localhost' }))).toEqual([['name', 'Enter a domain name such as example.com or müller.de.']])
    expect(issuesOf(domain({ name: 'exa mple.com' }))).toEqual([
      ['name', 'Enter a domain name such as example.com or müller.de.']
    ])
  })

  it('asks for a registrar and a client', () => {
    expect(issuesOf(domain({ idRegistrar: '', idClient: '' }))).toEqual([
      ['idRegistrar', 'Choose the registrar.'],
      ['idClient', 'Choose the client.']
    ])
  })

  it('asks for the expiry date, and wants a real one', () => {
    expect(issuesOf(domain({ expiresOn: '' }))).toEqual([['expiresOn', 'Enter the expiry date.']])
    expect(issuesOf(domain({ expiresOn: '2026-02-30' }))).toEqual([['expiresOn', 'Enter a real date, YYYY-MM-DD.']])
    expect(domain({ expiresOn: ' 2028-02-29 ' }).data).toMatchObject({ expiresOn: '2028-02-29' })
  })

  it.each(['', '  ', '-1', '12 EUR', '€12', '1.234', 'abc'])('refuses the price "%s"', (price) => {
    expect(issuesOf(domain({ price }))).toEqual([['price', 'Enter the price in euro, such as 12.50.']])
  })

  it('takes a price typed with spaces around it', () => {
    expect(domain({ price: '  12.50  ' }).data).toMatchObject({ priceCents: 1250 })
  })

  it('reads a price and writes the example of its refusal the way of the locale', () => {
    stubLocale('it-IT')

    expect(domain({ price: '1.234,50' }).data).toMatchObject({ priceCents: 123_450 })
    expect(issuesOf(domain({ price: 'abc' }))).toEqual([['price', 'Enter the price in euro, such as 12,50.']])
    const invoiced = (price: string) =>
      serviceSchema.safeParse({ ...EMPTY_SERVICE, name: 'web', invoiced: true, price, paymentTermsDays: '0' })
    expect(issuesOf(invoiced('abc'))).toEqual([['price', 'Enter the price in euro, such as 12,50.']])
    expect(invoiced('9,99').data).toMatchObject({ priceCents: 999 })
    expect(priceHint()).toBe('The amount of each invoice, in euro: 12,50.')
  })

  it('takes a price of nothing, as a free domain', () => {
    expect(domain({ price: '0' }).data).toMatchObject({ priceCents: 0 })
  })

  it('wants one of the five frequencies', () => {
    expect(domain({ invoiceFrequency: 'ONE_OFF' }).data).toMatchObject({ invoiceFrequency: 'ONE_OFF' })
    expect(issuesOf(domain({ invoiceFrequency: '' }))).toEqual([['invoiceFrequency', 'Choose how often it is invoiced.']])
    expect(issuesOf(domain({ invoiceFrequency: 'WEEKLY' }))).toEqual([['invoiceFrequency', 'Choose how often it is invoiced.']])
  })

  it('wants payment terms of 0 to 365 whole days', () => {
    expect(PAYMENT_TERMS_MAX).toBe(365)
    expect(domain({ paymentTermsDays: '0' }).data).toMatchObject({ paymentTermsDays: 0 })
    expect(domain({ paymentTermsDays: ' 365 ' }).data).toMatchObject({ paymentTermsDays: 365 })

    for (const paymentTermsDays of ['', '366', '-1', '1.5', '1e2', 'thirty', '99999999999999999999']) {
      expect(issuesOf(domain({ paymentTermsDays }))).toEqual([['paymentTermsDays', 'Enter a whole number of days, 0 to 365.']])
    }
  })

  it('says everything that is wrong at once, each beside its field', () => {
    expect(
      issuesOf(
        domain({ name: 'x', idClient: '', expiresOn: 'soon', price: 'free', paymentTermsDays: 'x', notes: 'n'.repeat(10_001) })
      )
    ).toEqual([
      ['name', 'Enter a domain name such as example.com or müller.de.'],
      ['idClient', 'Choose the client.'],
      ['expiresOn', 'Enter a real date, YYYY-MM-DD.'],
      ['price', 'Enter the price in euro, such as 12.50.'],
      ['paymentTermsDays', 'Enter a whole number of days, 0 to 365.'],
      ['notes', 'Use at most 10000 characters.']
    ])
  })
})

describe('subdomainSchema', () => {
  const schema = subdomainSchema('xn--mller-kva.de')
  const subdomain = (overrides: Record<string, unknown> = {}) =>
    schema.safeParse({ ...EMPTY_SUBDOMAIN, label: 'staging', ...overrides })

  it('turns a form into what createSubdomain takes', () => {
    expect(subdomain({ label: ' API.Staging ', environment: 'STAGING', notes: ' note ' }).data).toEqual({
      label: 'api.staging',
      environment: 'STAGING',
      notes: 'note'
    })
  })

  it('reads an empty environment and blank notes as null', () => {
    expect(subdomain().data).toEqual({ label: 'staging', environment: null, notes: null })
  })

  it('takes each of the four environments', () => {
    for (const environment of ['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION']) {
      expect(subdomain({ environment }).data).toMatchObject({ environment })
    }
  })

  it('refuses an environment that is not one', () => {
    expect(subdomain({ environment: 'QA' }).success).toBe(false)
  })

  it('asks for the label, and says what it wants when the label is not one', () => {
    expect(issuesOf(subdomain({ label: '  ' }))).toEqual([['label', 'Enter the label.']])
    expect(issuesOf(subdomain({ label: 'sta ging' }))).toEqual([
      ['label', 'Enter a label such as staging or api.staging, or @ for the domain itself.']
    ])
    expect(issuesOf(subdomain({ label: '-staging' }))).toEqual([
      ['label', 'Enter a label such as staging or api.staging, or @ for the domain itself.']
    ])
  })

  it('checks the label against the domain it goes under: the whole name must fit', () => {
    const long = subdomainSchema('x.test')
    const label = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(54)}`

    expect(long.safeParse({ ...EMPTY_SUBDOMAIN, label }).success).toBe(true)
    expect(long.safeParse({ ...EMPTY_SUBDOMAIN, label: `${label}e` }).success).toBe(false)
  })

  it('takes @, spaces around it aside, as the domain itself', () => {
    expect(subdomain({ label: ' @ ' }).data).toMatchObject({ label: '@' })
    expect(subdomainSchema(`${'a'.repeat(63)}.test`).safeParse({ ...EMPTY_SUBDOMAIN, label: '@' }).success).toBe(true)
  })

  it('writes an IDN label as its A-label', () => {
    expect(subdomain({ label: 'müller' }).data).toMatchObject({ label: 'xn--mller-kva' })
  })

  it('holds the notes to 10000 characters', () => {
    expect(subdomain({ notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(subdomain({ notes: 'n'.repeat(10_001) }))).toEqual([['notes', 'Use at most 10000 characters.']])
  })
})

describe('serviceSchema', () => {
  const service = (overrides: Record<string, unknown> = {}) =>
    serviceSchema.safeParse({ ...EMPTY_SERVICE, name: 'web', ...overrides })

  it('is a name and nothing else for a service with no port and no price: the billing group is all null', () => {
    expect(service().data).toEqual({
      name: 'web',
      idServer: null,
      host: null,
      port: null,
      url: null,
      version: null,
      repositoryUrl: null,
      notes: null,
      priceCents: null,
      invoiceFrequency: null,
      paymentTermsDays: null
    })
  })

  it('sends the billing group whole when the service is invoiced on its own', () => {
    expect(
      service({
        name: ' api ',
        port: ' 8080 ',
        notes: ' n ',
        invoiced: true,
        price: '9.99',
        invoiceFrequency: 'MONTHLY',
        paymentTermsDays: '15'
      }).data
    ).toEqual({
      name: 'api',
      idServer: null,
      host: null,
      port: 8080,
      url: null,
      version: null,
      repositoryUrl: null,
      notes: 'n',
      priceCents: 999,
      invoiceFrequency: 'MONTHLY',
      paymentTermsDays: 15
    })
  })

  it('takes where it is opened, its version and its repository without the spaces around them, and blanks as none', () => {
    expect(
      service({
        url: ' https://api.example.test/health ',
        version: ' 2.4.1 ',
        repositoryUrl: ' git@git.example.test:agency/api.git '
      }).data
    ).toMatchObject({
      url: 'https://api.example.test/health',
      version: '2.4.1',
      repositoryUrl: 'git@git.example.test:agency/api.git'
    })
    expect(service({ url: '  ', version: '  ', repositoryUrl: '  ' }).data).toMatchObject({
      url: null,
      version: null,
      repositoryUrl: null
    })
  })

  it('refuses an address that is not one of the kinds it takes, beside its field', () => {
    expect(issuesOf(service({ url: 'ftp://example.test', repositoryUrl: 'example.test/repository' }))).toEqual([
      ['url', SERVICE_URL_MESSAGE],
      ['repositoryUrl', REPOSITORY_URL_MESSAGE]
    ])
  })

  it.each(['url', 'repositoryUrl'])('holds %s to 2048 characters', (field) => {
    const address = `https://example.test/${'a'.repeat(2048 - 'https://example.test/'.length)}`

    expect(service({ [field]: address }).success).toBe(true)
    expect(issuesOf(service({ [field]: `${address}a` }))).toEqual([[field, 'Use at most 2048 characters.']])
  })

  it('holds the version to 100 characters', () => {
    expect(service({ version: 'v'.repeat(100) }).success).toBe(true)
    expect(issuesOf(service({ version: 'v'.repeat(101) }))).toEqual([['version', 'Use at most 100 characters.']])
  })

  it('counts a version in characters, as the service does', () => {
    expect(service({ version: '\u{1F680}'.repeat(100) }).success).toBe(true)
    expect(issuesOf(service({ version: '\u{1F680}'.repeat(101) }))).toEqual([['version', 'Use at most 100 characters.']])
  })

  it('refuses a version with a control character in it', () => {
    expect(issuesOf(service({ version: '1\t2' }))).toEqual([['version', SERVICE_VERSION_MESSAGE]])
  })

  it('says its sentences for the address, the version and the repository', () => {
    expect([SERVICE_URL_MESSAGE, SERVICE_VERSION_MESSAGE, REPOSITORY_URL_MESSAGE]).toEqual([
      'Enter an http or https address with no user name or password in it.',
      'Enter a version with no tab or other control character in it.',
      'Enter an http, https or ssh address, or git@host:path, with no password in it, and no user name in an http or https one.'
    ])
  })

  it('reads the price and the terms of a service without the spaces around them', () => {
    expect(service({ invoiced: true, price: ' 9.99 ', paymentTermsDays: ' 15 ' }).data).toMatchObject({
      priceCents: 999,
      paymentTermsDays: 15
    })
  })

  it('sends the group as nulls when it is off, whatever the hidden fields hold', () => {
    expect(
      service({ invoiced: false, price: 'rubbish', invoiceFrequency: 'MONTHLY', paymentTermsDays: 'x' }).data
    ).toMatchObject({
      priceCents: null,
      invoiceFrequency: null,
      paymentTermsDays: null
    })
  })

  it('says what is wrong with the price and the terms of a service that is invoiced, beside each', () => {
    expect(issuesOf(service({ invoiced: true, price: '', paymentTermsDays: '' }))).toEqual([
      ['price', 'Enter the price in euro, such as 12.50.'],
      ['paymentTermsDays', 'Enter a whole number of days, 0 to 365.']
    ])
    expect(issuesOf(service({ invoiced: true, price: '1', paymentTermsDays: '366' }))).toEqual([
      ['paymentTermsDays', 'Enter a whole number of days, 0 to 365.']
    ])
    expect(issuesOf(service({ invoiced: true, price: 'x', paymentTermsDays: '0' }))).toEqual([
      ['price', 'Enter the price in euro, such as 12.50.']
    ])
  })

  it('raises the price and the terms as custom issues, each on its own path', () => {
    const issues = service({ invoiced: true, price: '', paymentTermsDays: '' }).error?.issues

    expect(issues?.map((issue) => [issue.code, issue.path])).toEqual([
      ['custom', ['price']],
      ['custom', ['paymentTermsDays']]
    ])
  })

  it('takes a price of nothing and terms of nothing', () => {
    expect(service({ invoiced: true, price: '0', paymentTermsDays: '0' }).data).toMatchObject({
      priceCents: 0,
      paymentTermsDays: 0
    })
  })

  it('wants one of the five frequencies', () => {
    expect(issuesOf(service({ invoiceFrequency: '' }))).toEqual([['invoiceFrequency', 'Choose how often it is invoiced.']])
  })

  it('asks for the name, 100 characters at most', () => {
    expect(SERVICE_NAME_MAX).toBe(100)
    expect(issuesOf(service({ name: ' ' }))).toEqual([['name', 'Enter the service name.']])
    expect(service({ name: 'n'.repeat(100) }).success).toBe(true)
    expect(issuesOf(service({ name: 'n'.repeat(101) }))).toEqual([['name', 'Use at most 100 characters.']])
  })

  it('takes a server and where it listens on it, the host in lower case and without the spaces around it', () => {
    expect(service({ idServer: 'srv-1', host: ' LocalHost ' }).data).toMatchObject({ idServer: 'srv-1', host: 'localhost' })
    expect(service({ idServer: 'srv-1', host: 'FD00::1' }).data).toMatchObject({ idServer: 'srv-1', host: 'fd00::1' })
    expect(service({ idServer: 'srv-1', host: '10.0.0.5', invoiced: true, price: '1' }).data).toMatchObject({
      idServer: 'srv-1',
      host: '10.0.0.5',
      priceCents: 100
    })
    expect(service({ idServer: 'srv-1', host: '  ' }).data).toMatchObject({ idServer: 'srv-1', host: null })
    expect(service({ idServer: '', host: '' }).data).toMatchObject({ idServer: null, host: null })
  })

  it('refuses a host that is not localhost or an IP address, beside the field', () => {
    for (const host of ['db1', 'example.com', '10.0.0.256', '[::1]', '10.0.0.5:80']) {
      expect(issuesOf(service({ idServer: 'srv-1', host }))).toEqual([
        ['host', 'Enter localhost or an IP address, such as 10.0.0.5 or fd00::1.']
      ])
    }
  })

  it('wants the address of a port on a server, beside the address, and takes a server or a port alone', () => {
    for (const overrides of [{}, { invoiced: true, price: '1' }]) {
      const result = service({ idServer: 'srv-1', port: '80', ...overrides })

      expect(issuesOf(result)).toEqual([['host', 'Enter the IP or localhost it listens on: a port on a server needs one.']])
      expect(result.error?.issues[0]?.code).toBe('custom')
    }

    expect(service({ idServer: 'srv-1' }).success).toBe(true)
    expect(service({ port: '80' }).success).toBe(true)
    expect(service({ idServer: 'srv-1', host: 'localhost', port: '80' }).success).toBe(true)
  })

  it('wants a server for a host, billed or not, and says it beside the server', () => {
    for (const overrides of [{}, { invoiced: true, price: '1' }]) {
      const result = service({ host: 'localhost', ...overrides })

      expect(issuesOf(result)).toEqual([['idServer', 'Choose the server this address is on.']])
      expect(result.error?.issues[0]?.code).toBe('custom')
    }
  })

  it('wants a port of 1 to 65535, or none', () => {
    expect(PORT_MAX).toBe(65_535)
    expect(service({ port: '1' }).data).toMatchObject({ port: 1 })
    expect(service({ port: '65535' }).data).toMatchObject({ port: 65_535 })
    expect(service({ port: '   ' }).data).toMatchObject({ port: null })

    for (const port of ['0', '65536', '-1', '80.5', '8e3', 'http', '99999999999999999999']) {
      expect(issuesOf(service({ port }))).toEqual([['port', 'Enter a port from 1 to 65535.']])
    }
  })

  it('holds the notes to 10000 characters', () => {
    expect(service({ notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(service({ notes: 'n'.repeat(10_001) }))).toEqual([['notes', 'Use at most 10000 characters.']])
  })
})

describe('lanDomainSchema', () => {
  const website = (overrides: Record<string, unknown> = {}) =>
    lanDomainSchema.safeParse({ name: 'app.example.lan', idClient: '', notes: '', ...overrides })
  const messagesOf = (result: ReturnType<typeof website>) => result.error?.issues.map((issue) => issue.message)

  it('takes a name by the rule of a domain, a client or none, and notes', () => {
    expect(website({ name: '  MÜLLER.lan ' }).data).toEqual({ name: 'xn--mller-kva.lan', idClient: null, notes: null })
    expect(website({ idClient: 'cli-1', notes: ' n ' }).data).toEqual({ name: 'app.example.lan', idClient: 'cli-1', notes: 'n' })
  })

  it('says why it refuses a name', () => {
    expect(messagesOf(website({ name: ' ' }))).toEqual(['Enter the name.'])
    expect(messagesOf(website({ name: 'localhost' }))).toEqual(['Enter a name such as app.example.lan.'])
  })

  it('caps the notes as every note is capped', () => {
    expect(website({ notes: 'x'.repeat(NOTE_BODY_MAX) }).success).toBe(true)
    expect(website({ notes: 'x'.repeat(NOTE_BODY_MAX + 1) }).success).toBe(false)
  })
})

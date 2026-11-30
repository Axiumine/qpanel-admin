import { describe, expect, it } from 'vitest'

import {
  APEX_LABEL,
  FQDN_MAX,
  normalizeDomainName,
  normalizeHost,
  normalizeServiceHost,
  normalizeSubdomainLabel
} from '@/domains/dns'

/** A name of exactly `length` characters in labels of at most 63, ending in `.test`. */
const nameOfLength = (length: number): string => {
  const labels: string[] = []
  let remaining = length - '.test'.length

  while (remaining > 0) {
    const size = Math.min(63, remaining > 64 ? 63 : remaining)
    labels.push('a'.repeat(size))
    remaining -= size + 1
  }

  return `${labels.join('.')}.test`
}

describe('normalizeDomainName', () => {
  it.each([
    ['a plain name', 'example.com', 'example.com'],
    ['a name with a subdomain-like depth', 'www.example.co.uk', 'www.example.co.uk'],
    ['upper case, written in lower case', 'EXAMPLE.Com', 'example.com'],
    ['a hyphen inside a label', 'my-site.example.com', 'my-site.example.com'],
    ['digits in a label', '123.example.com', '123.example.com'],
    ['a final dot, dropped', 'example.com.', 'example.com'],
    ['a U-label, as its A-label', 'müller.de', 'xn--mller-kva.de'],
    ['an A-label, as it is', 'xn--mller-kva.de', 'xn--mller-kva.de'],
    ['a name in another script', 'пример.рф', 'xn--e1afmkfd.xn--p1ai'],
    ['an all-digit label that is not the last', '1.2.example', '1.2.example'],
    ['a TLD with a digit and a letter', 'example.c0m', 'example.c0m'],
    ['a TLD that starts with digits', 'example.1com', 'example.1com'],
    ['a TLD that ends with digits', 'example.com1', 'example.com1']
  ])('accepts %s', (_label, raw, expected) => {
    expect(normalizeDomainName(raw)).toBe(expected)
  })

  it.each([
    ['nothing', ''],
    ['one label', 'localhost'],
    ['one label and a final dot', 'example.'],
    ['an empty label', 'example..com'],
    ['a leading dot', '.example.com'],
    ['a leading hyphen', '-example.com'],
    ['a trailing hyphen', 'example-.com'],
    ['a hyphen at the start of the last label', 'example.-com'],
    ['a space', 'exa mple.com'],
    ['a leading space, which the caller trims', ' example.com'],
    ['a path', 'example.com/path'],
    ['a leading slash', '/example.com'],
    ['a query', 'example.com?x=1'],
    ['a user name', 'user@example.com'],
    ['a port', 'example.com:8080'],
    ['a percent escape', 'exa%6Dple.com'],
    ['an underscore', 'exa_mple.com'],
    ['a symbol', 'example!.com'],
    ['an IP address', '192.168.0.1'],
    ['a short IP address', '127.1'],
    ['an IP address whose last part has three digits', '10.0.0.255'],
    ['an IP address whose last part has two digits', '1.2.3.45'],
    ['an all-digit last label', 'example.123'],
    ['a label that starts with a combining mark', '\u0301.example.com']
  ])('refuses %s', (_label, raw) => {
    expect(normalizeDomainName(raw)).toBeNull()
  })

  it('holds a label to 63 characters', () => {
    expect(normalizeDomainName(`${'a'.repeat(63)}.com`)).toBe(`${'a'.repeat(63)}.com`)
    expect(normalizeDomainName(`${'a'.repeat(64)}.com`)).toBeNull()
    expect(normalizeDomainName(`a.${'b'.repeat(63)}`)).toBe(`a.${'b'.repeat(63)}`)
    expect(normalizeDomainName(`a.${'b'.repeat(64)}`)).toBeNull()
  })

  it('accepts a label of one character, and a label with a hyphen between two characters', () => {
    expect(normalizeDomainName('a.b')).toBe('a.b')
    expect(normalizeDomainName('a-b.c-d')).toBe('a-b.c-d')
    expect(normalizeDomainName('a--b.com')).toBe('a--b.com')
  })

  it('holds the whole name to 253 characters, in the A-label form', () => {
    expect(FQDN_MAX).toBe(253)
    expect(nameOfLength(253)).toHaveLength(253)
    expect(normalizeDomainName(nameOfLength(253))).toBe(nameOfLength(253))
    expect(normalizeDomainName(nameOfLength(254))).toBeNull()
    expect(normalizeDomainName(`${nameOfLength(253)}.`)).toBe(nameOfLength(253))
  })

  it('measures an IDN name after its conversion', () => {
    // `ü` takes two characters once it is punycode: 62 of them in one label is 63 typed and more than 63 converted.
    const typed = `${'ü'.repeat(30)}.com`

    expect(normalizeDomainName(typed)).toMatch(/^xn--[a-z0-9-]+\.com$/u)
    expect(normalizeDomainName(`${'ü'.repeat(60)}.com`)).toBeNull()
  })
})

describe('normalizeSubdomainLabel', () => {
  const DOMAIN = 'example.com'

  it.each([
    ['a label', 'staging', 'staging'],
    ['two labels', 'api.staging', 'api.staging'],
    ['upper case, in lower case', 'API.Staging', 'api.staging'],
    ['a number between letters', 'web1', 'web1'],
    ['a hyphen inside', 'my-app', 'my-app'],
    ['a lone number', '1', '1'],
    ['an IDN label, as its A-label', 'müller', 'xn--mller-kva'],
    ['@, the domain itself', '@', '@']
  ])('accepts %s', (_label, raw, expected) => {
    expect(normalizeSubdomainLabel(raw, DOMAIN)).toBe(expected)
  })

  it.each([
    ['nothing', ''],
    ['an empty label', 'api..staging'],
    ['a leading dot', '.staging'],
    ['a final dot', 'staging.'],
    ['a leading hyphen', '-staging'],
    ['a trailing hyphen', 'staging-'],
    ['a space', 'sta ging'],
    ['a slash', 'sta/ging'],
    ['an underscore', 'sta_ging'],
    ['@ before a label', '@.api'],
    ['@ inside a label', 'a@b'],
    ['two of @', '@@'],
    ['a percent escape', 'sta%67ing'],
    ['a port', 'staging:80'],
    ['a label that starts with a combining mark, which the URL parser refuses', '\u0301']
  ])('refuses %s', (_label, raw) => {
    expect(normalizeSubdomainLabel(raw, DOMAIN)).toBeNull()
  })

  it('writes the domain itself as @', () => {
    expect(APEX_LABEL).toBe('@')
  })

  it('holds each label to 63 characters', () => {
    expect(normalizeSubdomainLabel('a'.repeat(63), DOMAIN)).toBe('a'.repeat(63))
    expect(normalizeSubdomainLabel('a'.repeat(64), DOMAIN)).toBeNull()
    expect(normalizeSubdomainLabel(`${'a'.repeat(63)}.${'b'.repeat(63)}`, 'x.test')).toBe(`${'a'.repeat(63)}.${'b'.repeat(63)}`)
    expect(normalizeSubdomainLabel(`${'a'.repeat(63)}.${'b'.repeat(64)}`, 'x.test')).toBeNull()
  })

  it('holds the whole name it makes with the domain to 253 characters', () => {
    // 'x.test' is 6 characters, the dot before it makes 7: a label of 246 characters is a name of 253.
    const long = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(54)}`

    expect(long).toHaveLength(246)
    expect(normalizeSubdomainLabel(long, 'x.test')).toBe(long)
    expect(normalizeSubdomainLabel(`${long}e`, 'x.test')).toBeNull()
  })

  it('takes the domain into account when it cuts the label back out', () => {
    expect(normalizeSubdomainLabel('www', 'xn--mller-kva.de')).toBe('www')
    expect(normalizeSubdomainLabel('müller.www', 'xn--mller-kva.de')).toBe('xn--mller-kva.www')
  })
})

describe('normalizeHost', () => {
  it.each([
    ['a single label', 'db1', 'db1'],
    ['a host name', 'db1.example.com', 'db1.example.com'],
    ['upper case, written in lower case', 'DB1.Example.COM', 'db1.example.com'],
    ['a hyphen inside a label', 'db-1.example.com', 'db-1.example.com'],
    ['an all-digit label that is not the last', '1.2.example', '1.2.example'],
    ['a final dot, dropped', 'example.com.', 'example.com'],
    ['a label of 63 characters', `${'a'.repeat(63)}.test`, `${'a'.repeat(63)}.test`],
    ['an IPv4 address', '10.0.0.1', '10.0.0.1'],
    ['the lowest IPv4 address', '0.0.0.0', '0.0.0.0'],
    ['single-digit octets', '9.9.9.9', '9.9.9.9'],
    ['two-digit octets', '99.99.99.99', '99.99.99.99'],
    ['octets in the 100s', '199.199.199.199', '199.199.199.199'],
    ['octets in the 200s', '249.249.249.249', '249.249.249.249'],
    ['the highest IPv4 address', '255.255.255.255', '255.255.255.255'],
    ['an IPv4 address of a private network', '192.168.100.20', '192.168.100.20'],
    ['the IPv6 loopback', '::1', '::1'],
    ['an IPv6 address', '2001:db8::1', '2001:db8::1'],
    ['an IPv6 address in upper case, written in lower case', 'FE80::1', 'fe80::1'],
    ['an IPv6 address with an embedded IPv4 address', '::ffff:192.0.2.1', '::ffff:192.0.2.1']
  ])('accepts %s', (_label, raw, expected) => {
    expect(normalizeHost(raw)).toBe(expected)
  })

  it.each([
    ['nothing', ''],
    ['a lone dot', '.'],
    ['an empty label', 'a..b'],
    ['a leading dot', '.example.com'],
    ['a leading hyphen', '-db1'],
    ['a trailing hyphen', 'db1-'],
    ['a space', 'db 1'],
    ['a scheme', 'http://db1'],
    ['a path', 'db1/x'],
    ['a port', 'db1:5432'],
    ['a port that reads as IPv6 text', 'a:80'],
    ['a user', 'me@db1'],
    ['an underscore', 'db_1'],
    ['a name that is not ASCII', 'müller.de'],
    ['a label of 64 characters', `${'a'.repeat(64)}.test`],
    ['an IPv6 literal in brackets', '[::1]'],
    ['an IPv6 zone id', 'fe80::1%eth0'],
    ['text that is not an IPv6 address', '1:2'],
    ['hexadecimal and a colon that make no address', 'abc:'],
    ['an IPv6 address that closes the bracket and goes on', '::1]/x['],
    ['an IPv6 address that follows text which closes the bracket', '::1]/x[::1'],
    ['a name that ends in a number', 'example.123'],
    ['one label of digits', '123'],
    ['three octets', '1.2.3'],
    ['an octet over 255', '256.1.1.1'],
    ['an octet with a leading zero', '01.2.3.4'],
    ['five octets', '1.2.3.4.5'],
    ['text before an IPv4 address', 'x1.2.3.4'],
    ['a dot after an IPv4 address, which is a fifth empty label', '1.2.3.4..']
  ])('refuses %s', (_label, raw) => {
    expect(normalizeHost(raw)).toBeNull()
  })

  it('accepts a name of exactly 253 characters and refuses one of 254', () => {
    expect(normalizeHost(nameOfLength(FQDN_MAX))).toBe(nameOfLength(FQDN_MAX))
    expect(normalizeHost(nameOfLength(FQDN_MAX + 1))).toBeNull()
  })
})

describe('normalizeServiceHost', () => {
  it.each([
    ['localhost', 'localhost', 'localhost'],
    ['localhost in upper case', 'LOCALHOST', 'localhost'],
    ['an IPv4 address', '10.0.0.5', '10.0.0.5'],
    ['the highest IPv4 address', '255.255.255.255', '255.255.255.255'],
    ['an IPv6 address', '::1', '::1'],
    ['an IPv6 address in upper case', 'FD00::A', 'fd00::a'],
    ['an IPv4 address inside an IPv6 one', '::ffff:10.0.0.5', '::ffff:10.0.0.5']
  ])('accepts %s', (_label, raw, expected) => {
    expect(normalizeServiceHost(raw)).toBe(expected)
  })

  it.each([
    ['nothing', ''],
    ['a host name', 'db1'],
    ['a domain name', 'example.com'],
    ['localhost with a final dot', 'localhost.'],
    ['a name that contains localhost', 'localhost2'],
    ['an octet over 255', '10.0.0.256'],
    ['three octets', '10.0.0'],
    ['an IPv6 address in brackets', '[::1]'],
    ['a zone', 'fe80::1%eth0'],
    ['a netmask', '10.0.0.0/24'],
    ['a port', '10.0.0.5:80']
  ])('refuses %s', (_label, raw) => {
    expect(normalizeServiceHost(raw)).toBeNull()
  })
})

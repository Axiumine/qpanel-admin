import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { serviceAddress } from '@/domains/address'
import { FQDN_MAX, normalizeDomainName, normalizeHost, normalizeServiceHost, normalizeSubdomainLabel } from '@/domains/dns'
import { isCalendarDate, wholeNumberBetween } from '@/domains/schemas'

import { domainName, hostName, ipv4, ipv6, label, port, typedName } from './arbitraries'

const STORED_LABEL = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/u

const expectStoredName = (name: string): void => {
  expect(name.length).toBeLessThanOrEqual(FQDN_MAX)
  expect(name.split('.').filter((part) => !STORED_LABEL.test(part))).toEqual([])
}

describe('domain names', () => {
  it('are null or a name of valid labels, which reads as itself again', async () => {
    await fc.assert(
      fc.property(typedName, (typed) => {
        const name = normalizeDomainName(typed)

        if (name === null) return

        expectStoredName(name)
        expect(name.split('.').length).toBeGreaterThanOrEqual(2)
        expect(normalizeDomainName(name)).toBe(name)
      }),
      { numRuns: 500 }
    )
  })

  it('that are plain ASCII are taken in any case and with a final dot', async () => {
    await fc.assert(
      fc.property(domainName, (name) => {
        expect(normalizeDomainName(name)).toBe(name)
        expect(normalizeDomainName(`${name.toUpperCase()}.`)).toBe(name)
      })
    )
  })

  it('give subdomain labels that are the domain itself, null, or fit under it and read as themselves again', async () => {
    await fc.assert(
      fc.property(fc.oneof(typedName, label, fc.constant('@')), domainName, (typed, domain) => {
        const read = normalizeSubdomainLabel(typed, domain)

        if (read === null || read === '@') return

        expectStoredName(`${read}.${domain}`)
        expect(normalizeSubdomainLabel(read, domain)).toBe(read)
      }),
      { numRuns: 300 }
    )
  })
})

describe('hosts', () => {
  const typed = fc.oneof(
    typedName,
    hostName,
    hostName.map((host) => host.toUpperCase())
  )

  it('of a server are null or lower case with nothing of an address bar, and read as themselves again', async () => {
    await fc.assert(
      fc.property(typed, (text) => {
        const host = normalizeHost(text)

        if (host === null) return

        expect(host).toBe(host.toLowerCase())
        expect(host).not.toMatch(/[\s/\\?#@[\]%]/u)
        expect(normalizeHost(host)).toBe(host)
      }),
      { numRuns: 500 }
    )
  })

  it('of a service are localhost or an IP address, each also a server host', async () => {
    await fc.assert(
      fc.property(fc.oneof(typed, fc.constant('LocalHost')), (text) => {
        const host = normalizeServiceHost(text)

        if (host === null) return

        expect(host === 'localhost' || /^[0-9.]+$/u.test(host) || host.includes(':')).toBe(true)
        expect(normalizeServiceHost(host)).toBe(host)
        expect(normalizeHost(host)).toBe(host)
      }),
      { numRuns: 300 }
    )
  })

  it('take every IP address and every ASCII name', async () => {
    await fc.assert(
      fc.property(ipv4, ipv6, domainName, (four, six, name) => {
        expect(normalizeServiceHost(four)).toBe(four)
        expect(normalizeServiceHost(six.toUpperCase())).toBe(six)
        expect(normalizeHost(name)).toBe(name)
      })
    )
  })

  it('with a port make an address that tells the two apart again', async () => {
    await fc.assert(
      fc.property(fc.oneof(ipv6, domainName), port, (host, number) => {
        const address = serviceAddress({ host, port: number })!
        const colon = address.lastIndexOf(':')

        expect(address.slice(colon + 1)).toBe(String(number))
        expect(address.slice(0, colon).replace(/^\[(.*)\]$/u, '$1')).toBe(host)
        expect(address.startsWith('[')).toBe(host.includes(':'))
      })
    )
  })
})

describe('typed values', () => {
  it('make a calendar date only of a real day written YYYY-MM-DD', async () => {
    const days = fc.date({ min: new Date('1000-01-01'), max: new Date('9999-12-31'), noInvalidDate: true })

    await fc.assert(
      fc.property(days, fc.string(), (day, junk) => {
        expect(isCalendarDate(day.toISOString().slice(0, 10))).toBe(true)
        if (isCalendarDate(junk)) expect(junk).toMatch(/^\d{4}-\d{2}-\d{2}$/u)
      })
    )
  })

  it('make a whole number only of digits within the bounds', async () => {
    const typed = fc.oneof(fc.string(), fc.nat().map(String), fc.constantFrom('1e3', '-1', '+1', '1.5', ' 7', '0x10', '007'))

    await fc.assert(
      fc.property(typed, fc.nat(1000), fc.nat(100_000), (text, min, span) => {
        const value = wholeNumberBetween(text, min, min + span)

        if (value === null) return

        expect(text).toMatch(/^\d+$/u)
        expect(value).toBe(Number(text))
        expect(value).toBeGreaterThanOrEqual(min)
        expect(value).toBeLessThanOrEqual(min + span)
      })
    )
  })
})

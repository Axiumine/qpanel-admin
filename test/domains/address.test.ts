import { describe, expect, it } from 'vitest'

import { serviceAddress } from '@/domains/address'

describe('serviceAddress', () => {
  it.each([
    ['a host and a port', { host: '10.0.0.5', port: 8080 }, '10.0.0.5:8080'],
    ['localhost and a port', { host: 'localhost', port: 5432 }, 'localhost:5432'],
    ['an IPv6 host and a port, in brackets', { host: 'fd00::1', port: 443 }, '[fd00::1]:443'],
    ['a host alone', { host: '10.0.0.5', port: null }, '10.0.0.5'],
    ['an IPv6 host alone, as it is', { host: 'fd00::1' }, 'fd00::1'],
    ['a port alone', { host: null, port: 8080 }, 'Port 8080'],
    ['a port, with no host said', { port: 22 }, 'Port 22']
  ])('says %s', (_label, service, said) => {
    expect(serviceAddress(service)).toBe(said)
  })

  it('says nothing for a service with neither', () => {
    expect(serviceAddress({ host: null, port: null })).toBeNull()
    expect(serviceAddress({})).toBeNull()
  })
})

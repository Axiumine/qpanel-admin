import { describe, expect, it } from 'vitest'

import { environmentOf } from '@/domains/environment'
import { addressesText, addressText, datacentersOf, environmentsText, nodesText } from '@/instances/labels'

describe('environmentsText', () => {
  it('names the one environment of an instance', () => {
    expect(environmentsText(['DEVELOPMENT'])).toBe('Development')
    expect(environmentsText(['PRODUCTION'])).toBe('Production')
  })

  it('names every environment, in the order given, with a comma between them', () => {
    expect(environmentsText(['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'])).toBe(
      'Development, Testing, Staging, Production'
    )
    expect(environmentsText(['STAGING', 'PRODUCTION'])).toBe('Staging, Production')
  })
})

describe('datacentersOf', () => {
  const at = (idDatacenter: string, datacenterName: string) => ({ idDatacenter, datacenterName })

  it('is the one datacenter of an instance, however many of its nodes are there', () => {
    expect(datacentersOf([at('dc-1', 'Hetzner FSN1')])).toEqual([at('dc-1', 'Hetzner FSN1')])
    expect(datacentersOf([at('dc-1', 'Hetzner FSN1'), at('dc-1', 'Hetzner FSN1'), at('dc-1', 'Hetzner FSN1')])).toEqual([
      at('dc-1', 'Hetzner FSN1')
    ])
  })

  it('has each datacenter once, in the order of the nodes', () => {
    const nodes = [at('dc-2', 'Home rack'), at('dc-1', 'Hetzner FSN1'), at('dc-2', 'Home rack'), at('dc-3', 'Aruba')]

    expect(datacentersOf(nodes)).toEqual([at('dc-2', 'Home rack'), at('dc-1', 'Hetzner FSN1'), at('dc-3', 'Aruba')])
  })

  it('tells two datacenters apart by id, whatever their names', () => {
    expect(datacentersOf([at('dc-1', 'Rack'), at('dc-2', 'Rack'), at('dc-1', 'Rack')])).toEqual([
      at('dc-1', 'Rack'),
      at('dc-2', 'Rack')
    ])
  })

  it('is empty for no node', () => {
    expect(datacentersOf([])).toEqual([])
  })
})

describe('nodesText', () => {
  it.each([
    [0, '0 nodes'],
    [1, '1 node'],
    [2, '2 nodes'],
    [50, '50 nodes']
  ])('says %i as %j', (count, text) => {
    expect(nodesText(count)).toBe(text)
  })
})

describe('environmentOf', () => {
  it.each(['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION'] as const)('reads %s as itself', (environment) => {
    expect(environmentOf(environment)).toBe(environment)
  })

  it.each(['', 'production', 'QA'])('reads %j as "all"', (value) => {
    expect(environmentOf(value)).toBe('')
  })
})

describe('addressText', () => {
  it.each([
    ['db1.example.test', 5432, 'db1.example.test:5432'],
    ['10.0.0.1', 6379, '10.0.0.1:6379'],
    ['2001:db8::1', 27_017, '[2001:db8::1]:27017']
  ])('writes %s on port %i as %j', (host, port, text) => {
    expect(addressText({ host, port })).toBe(text)
  })

  it('joins every address of a node, in order, and is empty for none', () => {
    expect(
      addressesText([
        { host: 'b', port: 2 },
        { host: 'a', port: 1 }
      ])
    ).toBe('b:2, a:1')
    expect(addressesText([])).toBe('')
  })
})

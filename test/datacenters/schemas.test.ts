import { describe, expect, it } from 'vitest'

import { datacenterToFormInput, EMPTY_DATACENTER } from '@/datacenters/form'
import { DATACENTER_NAME_MAX, DATACENTER_REGION_MAX, datacenterSchema, REGION_REQUIRED } from '@/datacenters/schemas'

const place = { name: 'Falkenstein, Germany', latitude: 50.4779, longitude: 12.3713 }

const datacenter = (overrides: Record<string, unknown> = {}) =>
  datacenterSchema.safeParse({ ...EMPTY_DATACENTER, name: 'Hetzner FSN1', ...overrides })

/** Each issue as `[field, message]`. */
const issuesOf = (result: { error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path[0], issue.message])

describe('datacenterSchema', () => {
  it('turns a form into what createDatacenter takes: every text trimmed, a blank one as null', () => {
    expect(
      datacenter({ name: '  Hetzner FSN1  ', idDatacenterProvider: 'prov-1', region: '  fsn1  ', notes: '  rack 3  ' }).data
    ).toEqual({
      name: 'Hetzner FSN1',
      idDatacenterProvider: 'prov-1',
      region: 'fsn1',
      geoRegion: null,
      notes: 'rack 3'
    })
    expect(datacenter({ region: 'r' }).data).toEqual({
      name: 'Hetzner FSN1',
      idDatacenterProvider: null,
      region: 'r',
      geoRegion: null,
      notes: null
    })
    expect(datacenter({ idDatacenterProvider: '', region: '\t', geoRegion: place, notes: '\n' }).data).toEqual({
      name: 'Hetzner FSN1',
      idDatacenterProvider: null,
      region: null,
      geoRegion: place,
      notes: null
    })
  })

  it('keeps of a GEO Region only its name and coordinates', () => {
    expect(datacenter({ geoRegion: { ...place, __typename: 'GeoRegion' } }).data?.geoRegion).toStrictEqual(place)
  })

  it.each([
    ['neither is filled in', {}],
    ['the region is blank', { region: '  ' }]
  ])('needs a region or a GEO Region, and says so beside the region: %s', (_label, fields) => {
    expect(issuesOf(datacenter(fields))).toEqual([['region', REGION_REQUIRED]])
    expect(REGION_REQUIRED).toBe('Enter a region, or choose a GEO Region.')
  })

  it('needs a name, and says so beside the field', () => {
    expect(issuesOf(datacenter({ name: '   ', region: 'r' }))).toEqual([['name', 'Enter the datacenter name.']])
  })

  it('takes a name of exactly 100 characters and refuses 101, counted after the trim', () => {
    expect(datacenter({ region: 'r', name: ` ${'n'.repeat(DATACENTER_NAME_MAX)} ` }).success).toBe(true)
    expect(issuesOf(datacenter({ region: 'r', name: 'n'.repeat(DATACENTER_NAME_MAX + 1) }))).toEqual([
      ['name', 'The name is at most 100 characters.']
    ])
  })

  it.each([
    ['region', DATACENTER_REGION_MAX],
    ['notes', 10_000]
  ])('takes the %s up to %i characters and refuses one more', (field, max) => {
    expect(datacenter({ region: 'r', [field]: 'x'.repeat(max) }).success).toBe(true)
    expect(issuesOf(datacenter({ region: 'r', [field]: 'x'.repeat(max + 1) }))).toEqual([
      [field, `Use at most ${String(max)} characters.`]
    ])
  })
})

describe('the datacenter form values', () => {
  it('starts empty', () => {
    expect(EMPTY_DATACENTER).toEqual({ name: '', idDatacenterProvider: '', region: '', geoRegion: null, notes: '' })
  })

  it('puts a saved datacenter in the form, a blank where a field is null or absent', () => {
    expect(
      datacenterToFormInput({ name: 'Home', idDatacenterProvider: 'prov-1', region: 'Milan', geoRegion: place, notes: 'Rack 3' })
    ).toEqual({
      name: 'Home',
      idDatacenterProvider: 'prov-1',
      region: 'Milan',
      geoRegion: place,
      notes: 'Rack 3'
    })
    expect(
      datacenterToFormInput({ name: 'Home', idDatacenterProvider: null, region: null, geoRegion: null, notes: null })
    ).toEqual({
      name: 'Home',
      idDatacenterProvider: '',
      region: '',
      geoRegion: null,
      notes: ''
    })
    expect(datacenterToFormInput({ name: 'Home' })).toEqual({
      name: 'Home',
      idDatacenterProvider: '',
      region: '',
      geoRegion: null,
      notes: ''
    })
  })
})

import { describe, expect, it } from 'vitest'

import { datacenterToFormInput, EMPTY_DATACENTER } from '@/datacenters/form'
import { DATACENTER_NAME_MAX, DATACENTER_PROVIDER_MAX, DATACENTER_REGION_MAX, datacenterSchema } from '@/datacenters/schemas'

const datacenter = (overrides: Record<string, unknown> = {}) =>
  datacenterSchema.safeParse({ ...EMPTY_DATACENTER, name: 'Hetzner FSN1', ...overrides })

/** Each issue as `[field, message]`. */
const issuesOf = (result: { error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path[0], issue.message])

describe('datacenterSchema', () => {
  it('turns a form into what createDatacenter takes: every text trimmed, a blank one as null', () => {
    expect(
      datacenter({ name: '  Hetzner FSN1  ', provider: '  Hetzner  ', region: '  fsn1  ', notes: '  rack 3  ' }).data
    ).toEqual({
      name: 'Hetzner FSN1',
      provider: 'Hetzner',
      region: 'fsn1',
      notes: 'rack 3'
    })
    expect(datacenter().data).toEqual({ name: 'Hetzner FSN1', provider: null, region: null, notes: null })
    expect(datacenter({ provider: '   ', region: '\t', notes: '\n' }).data).toEqual({
      name: 'Hetzner FSN1',
      provider: null,
      region: null,
      notes: null
    })
  })

  it('needs a name, and says so beside the field', () => {
    expect(issuesOf(datacenter({ name: '   ' }))).toEqual([['name', 'Enter the datacenter name.']])
  })

  it('takes a name of exactly 100 characters and refuses 101, counted after the trim', () => {
    expect(datacenter({ name: ` ${'n'.repeat(DATACENTER_NAME_MAX)} ` }).success).toBe(true)
    expect(issuesOf(datacenter({ name: 'n'.repeat(DATACENTER_NAME_MAX + 1) }))).toEqual([
      ['name', 'The name is at most 100 characters.']
    ])
  })

  it.each([
    ['provider', DATACENTER_PROVIDER_MAX],
    ['region', DATACENTER_REGION_MAX],
    ['notes', 10_000]
  ])('takes the %s up to %i characters and refuses one more', (field, max) => {
    expect(datacenter({ [field]: 'x'.repeat(max) }).success).toBe(true)
    expect(issuesOf(datacenter({ [field]: 'x'.repeat(max + 1) }))).toEqual([[field, `Use at most ${String(max)} characters.`]])
  })
})

describe('the datacenter form values', () => {
  it('starts empty', () => {
    expect(EMPTY_DATACENTER).toEqual({ name: '', provider: '', region: '', notes: '' })
  })

  it('puts a saved datacenter in the form, a blank where a field is null or absent', () => {
    expect(datacenterToFormInput({ name: 'Home', provider: 'The agency', region: 'Milan', notes: 'Rack 3' })).toEqual({
      name: 'Home',
      provider: 'The agency',
      region: 'Milan',
      notes: 'Rack 3'
    })
    expect(datacenterToFormInput({ name: 'Home', provider: null, region: null, notes: null })).toEqual({
      name: 'Home',
      provider: '',
      region: '',
      notes: ''
    })
    expect(datacenterToFormInput({ name: 'Home' })).toEqual({ name: 'Home', provider: '', region: '', notes: '' })
  })
})

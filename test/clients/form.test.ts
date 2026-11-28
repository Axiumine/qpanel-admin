import { describe, expect, it } from 'vitest'

import { CLIENT_FIELD_NAMES } from '@/clients/fields'
import { clientToFormInput, EMPTY_CLIENT } from '@/clients/form'

import { EMPTY_FIELDS, FULL_FIELDS } from '../helpers/clients'

describe('EMPTY_CLIENT', () => {
  it('has every field, empty', () => {
    expect(Object.keys(EMPTY_CLIENT).sort()).toEqual([...CLIENT_FIELD_NAMES].sort())
    expect(Object.values(EMPTY_CLIENT).every((value) => value === '')).toBe(true)
  })
})

describe('clientToFormInput', () => {
  it('puts each saved value in its field', () => {
    expect(clientToFormInput(FULL_FIELDS)).toEqual(FULL_FIELDS)
  })

  it('writes an empty string for a field the client has no value for, whether it is null or missing', () => {
    expect(clientToFormInput({ ...EMPTY_FIELDS, legalName: 'Acme S.r.l.' })).toEqual({
      ...EMPTY_CLIENT,
      legalName: 'Acme S.r.l.'
    })
    expect(clientToFormInput({ legalName: 'Acme S.r.l.' })).toEqual({ ...EMPTY_CLIENT, legalName: 'Acme S.r.l.' })
  })

  it('leaves out what is not a field of the form', () => {
    const input = clientToFormInput({ ...FULL_FIELDS, id: 'cli-1', notes: [] } as never)

    expect(Object.keys(input).sort()).toEqual([...CLIENT_FIELD_NAMES].sort())
  })
})

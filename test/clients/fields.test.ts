import { print } from 'graphql'
import { describe, expect, it } from 'vitest'

import { ClientDocument } from '@/api/operations/adminResource/client'
import { CLIENT_FIELD_GROUPS, CLIENT_FIELD_NAMES } from '@/clients/fields'
import { clientSchema } from '@/clients/schemas'

describe('CLIENT_FIELD_GROUPS', () => {
  it('has four groups, in the order of the form', () => {
    expect(CLIENT_FIELD_GROUPS.map((group) => group.title)).toEqual(['Identity', 'Address', 'Contacts', 'Billing'])
  })

  it('lists the fields of each group, with the words the form and the detail page use', () => {
    expect(CLIENT_FIELD_GROUPS.map((group) => group.fields.map((field) => [field.name, field.label, field.type]))).toEqual([
      [
        ['legalName', 'Legal name', 'text'],
        ['tradingName', 'Trading name', 'text'],
        ['vatNumber', 'VAT number', 'text'],
        ['taxCode', 'Tax code', 'text']
      ],
      [
        ['addressLine', 'Address', 'text'],
        ['postalCode', 'Postal code', 'text'],
        ['city', 'City', 'text'],
        ['province', 'Province', 'text'],
        ['countryCode', 'Country code', 'text']
      ],
      [
        ['email', 'Email', 'email'],
        ['phone', 'Phone', 'tel'],
        ['pec', 'Certified email (PEC)', 'email'],
        ['contactName', 'Contact name', 'text'],
        ['contactPhone', 'Contact phone', 'tel'],
        ['contactEmail', 'Contact email', 'email']
      ],
      [
        ['billingEmail', 'Billing email', 'email'],
        ['sdiCode', 'SDI code', 'text'],
        ['iban', 'IBAN', 'text'],
        ['billingAddressLine', 'Billing address', 'text'],
        ['billingPostalCode', 'Billing postal code', 'text'],
        ['billingCity', 'Billing city', 'text'],
        ['billingProvince', 'Billing province', 'text'],
        ['billingCountryCode', 'Billing country code', 'text']
      ]
    ])
  })

  it('says the Italian terms in the hints, beside an English label', () => {
    const hints = Object.fromEntries(
      CLIENT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => [field.name, field.hint]))
    )

    expect(hints).toMatchObject({
      pec: 'Italian certified email (PEC).',
      sdiCode: 'SDI code (e-invoicing): the Italian recipient code.',
      taxCode: 'Tax code (codice fiscale).',
      vatNumber: 'VAT number (partita IVA). Leave it empty for a foreign client.'
    })
  })

  it('gives every field a hint or none, never an empty one', () => {
    for (const group of CLIENT_FIELD_GROUPS) {
      for (const field of group.fields) expect(field.hint).not.toBe('')
    }
  })
})

describe('CLIENT_FIELD_NAMES', () => {
  it('is every field of every group, in order', () => {
    expect(CLIENT_FIELD_NAMES).toEqual(CLIENT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => field.name)))
    expect(CLIENT_FIELD_NAMES).toHaveLength(23)
    expect(new Set(CLIENT_FIELD_NAMES).size).toBe(23)
  })

  it('is the fields of the schema', () => {
    expect([...CLIENT_FIELD_NAMES].sort()).toEqual(Object.keys(clientSchema.shape).sort())
  })

  it('is what the Client query asks for, apart from the id, the dates, the notes and the domains', () => {
    // The notes and the domains come last, each with a selection of its own.
    const selected = print(ClientDocument)
      .split('notes {')[0]!
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /^[a-zA-Z]+$/.test(line))
      .filter((name) => !['client', 'id', 'archivedAt', 'createdAt', 'updatedAt'].includes(name))

    expect(selected.sort()).toEqual([...CLIENT_FIELD_NAMES].sort())
  })

  it('asks for the notes and the domains of the client after its fields', () => {
    const text = print(ClientDocument)

    expect(text.indexOf('notes {')).toBeGreaterThan(text.indexOf('updatedAt'))
    expect(text.indexOf('domains {')).toBeGreaterThan(text.indexOf('notes {'))
  })
})

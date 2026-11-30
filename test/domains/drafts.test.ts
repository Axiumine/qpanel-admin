import { describe, expect, it } from 'vitest'

import type { NewSubdomain } from '@/domains/drafts'
import { hasContents, newUserKey } from '@/domains/drafts'

const NOTHING: NewSubdomain = {
  label: 'staging',
  environment: null,
  notes: null,
  services: [],
  idAppDatabaseUsers: [],
  newDatabaseUsers: []
}

const onNew = (idDbInstance: string, name: string, username = 'app') => ({ newDatabase: { idDbInstance, name }, username })
const onOld = (idAppDatabase: string, username = 'app') => ({ idAppDatabase, username })

describe('newUserKey', () => {
  it('tells a user that brings a database by the database alone: another user cannot bring it too', () => {
    expect(newUserKey(onNew('ins-1', 'shop', 'app'))).toBe(newUserKey(onNew('ins-1', 'shop', 'other')))
    expect(newUserKey(onNew('ins-1', 'shop'))).not.toBe(newUserKey(onNew('ins-2', 'shop')))
    expect(newUserKey(onNew('ins-1', 'shop'))).not.toBe(newUserKey(onNew('ins-1', 'blog')))
  })

  it('tells a user of a database that exists by that database and its name', () => {
    expect(newUserKey(onOld('db-1', 'app'))).toBe(newUserKey({ ...onOld('db-1', 'app'), newDatabase: null }))
    expect(newUserKey(onOld('db-1', 'app'))).not.toBe(newUserKey(onOld('db-1', 'other')))
    expect(newUserKey(onOld('db-1', 'app'))).not.toBe(newUserKey(onOld('db-2', 'app')))
  })

  it('never takes a new database for one that exists', () => {
    expect(newUserKey(onNew('x', 'y'))).not.toBe(newUserKey(onOld('x', 'y')))
  })
})

describe('hasContents', () => {
  it('is false for a subdomain that is its fields alone', () => {
    expect(hasContents(NOTHING)).toBe(false)
  })

  it.each([
    [
      'a service',
      {
        services: [
          {
            name: 'web',
            idServer: null,
            host: null,
            port: null,
            notes: null,
            priceCents: null,
            invoiceFrequency: null,
            paymentTermsDays: null
          }
        ]
      }
    ],
    ['a linked user', { idAppDatabaseUsers: ['usr-1'] }],
    ['a new user', { newDatabaseUsers: [onOld('db-1')] }]
  ])('is true with %s', (_label, contents) => {
    expect(hasContents({ ...NOTHING, ...contents })).toBe(true)
  })

  it('counts each list, however long the others are', () => {
    expect(hasContents({ ...NOTHING, idAppDatabaseUsers: ['usr-1'], newDatabaseUsers: [onOld('db-1')] })).toBe(true)
  })
})

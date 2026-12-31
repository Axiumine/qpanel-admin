import { describe, expect, it } from 'vitest'

import { DATABASE_NAME_TAKEN, USER_NAME_TAKEN } from '@/databases/messages'
import type { NewSubdomain, NewUserDraft } from '@/domains/drafts'
import { draftServiceSchema, draftUserSchema, hasContents, newDatabaseClash, newUserKey } from '@/domains/drafts'
import { EMPTY_SERVICE } from '@/domains/form'
import { ADDRESS_DRAFT_TWICE, DATABASE_DRAFT_TWICE, SERVICE_DRAFT_TWICE, USERNAME_DRAFT_TWICE } from '@/domains/messages'
import type { ServiceFormValues } from '@/domains/schemas'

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
            url: null,
            version: null,
            repositoryUrl: null,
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

const LISTED: ServiceFormValues = {
  name: 'web',
  idServer: 'srv-1',
  host: 'localhost',
  port: 80,
  url: null,
  version: null,
  repositoryUrl: null,
  notes: null,
  priceCents: null,
  invoiceFrequency: null,
  paymentTermsDays: null
}

describe('draftServiceSchema', () => {
  /** Where and why one more service is refused beside those listed: the field and the sentence of each reason. */
  const refusals = (typed: Partial<typeof EMPTY_SERVICE>, listed: readonly ServiceFormValues[] = [LISTED]) => {
    const parsed = draftServiceSchema(listed).safeParse({ ...EMPTY_SERVICE, name: 'api', ...typed })

    return parsed.success ? [] : parsed.error.issues.map(({ path, message }) => [path.join('.'), message])
  }
  const taken = [['port', ADDRESS_DRAFT_TWICE]]

  it('takes a service that has neither the name nor the address of one listed', () => {
    expect(refusals({ idServer: 'srv-1', host: 'localhost', port: '81' })).toEqual([])
    expect(refusals({ idServer: 'srv-2', host: 'localhost', port: '80' })).toEqual([])
    expect(refusals({ idServer: 'srv-1', host: '10.0.0.5', port: '80' })).toEqual([])
    expect(refusals({ name: 'Web' })).toEqual([])
    expect(refusals({}, [])).toEqual([])
  })

  it('refuses the name of a service listed, on the name', () => {
    expect(refusals({ name: ' web ' })).toEqual([['name', SERVICE_DRAFT_TWICE]])
    expect(refusals({ name: 'web' }, [{ ...LISTED, name: 'db' }, LISTED])).toEqual([['name', SERVICE_DRAFT_TWICE]])
  })

  it('refuses the host and port of a service listed on that server, on the port', () => {
    expect(refusals({ idServer: 'srv-1', host: 'localhost', port: '80' })).toEqual(taken)
    expect(
      refusals({ idServer: 'srv-1', host: 'LOCALHOST', port: '80' }, [{ ...LISTED, name: 'db', port: 81 }, LISTED])
    ).toEqual(taken)
  })

  it('reads localhost as 127.0.0.1, and an IPv6 address as one however it is written', () => {
    expect(refusals({ idServer: 'srv-1', host: '127.0.0.1', port: '80' })).toEqual(taken)
    expect(refusals({ idServer: 'srv-1', host: 'localhost', port: '80' }, [{ ...LISTED, host: '127.0.0.1' }])).toEqual(taken)
    expect(refusals({ idServer: 'srv-1', host: '0:0:0:0:0:0:0:1', port: '80' }, [{ ...LISTED, host: '::1' }])).toEqual(taken)
    expect(refusals({ idServer: 'srv-1', host: '::1', port: '80' })).toEqual([])
    expect(refusals({ idServer: 'srv-1', host: '::2', port: '80' }, [{ ...LISTED, host: '::1' }])).toEqual([])
  })

  it('tells a host from the port after it', () => {
    const listed = { ...LISTED, host: '10.0.0.1', port: 180 }

    expect(refusals({ idServer: 'srv-1', host: '10.0.0.11', port: '80' }, [listed])).toEqual([])
  })

  it('takes no address from another service when either names no host or no port', () => {
    const noPort = { ...LISTED, port: null }
    const noHost = { ...LISTED, host: null }

    expect(refusals({ idServer: 'srv-1', host: 'localhost' }, [noPort])).toEqual([])
    expect(refusals({ idServer: 'srv-1', host: 'localhost', port: '80' }, [noPort, noHost])).toEqual([])
  })

  it('asks for the address of a service that has a server and a port, whatever is listed', () => {
    const needed = [['host', 'Enter the IP or localhost it listens on: a port on a server needs one.']]

    expect(refusals({ idServer: 'srv-1', port: '80' }, [])).toEqual(needed)
    expect(refusals({ idServer: 'srv-1', port: '80' }, [{ ...LISTED, host: null }])).toEqual(needed)
  })

  it('keeps the rules of a service', () => {
    expect(refusals({ name: '' })).toEqual([['name', 'Enter the service name.']])
  })
})

const DATABASE = { id: 'db-1', users: [{ username: 'app' }, { username: 'reports' }] }
const draftOn = (input: NewUserDraft['input']): NewUserDraft => ({ name: 'listed', engine: 'POSTGRES', roles: [], input })

describe('draftUserSchema', () => {
  const typed = { username: 'editor', authDatabase: '', hostPattern: '', password: '', notes: '' }
  const refusals = (username: string, listed: readonly NewUserDraft[] = []) => {
    const parsed = draftUserSchema('POSTGRES', DATABASE, listed).safeParse({ ...typed, username })

    return parsed.success ? [] : parsed.error.issues.map(({ path, message }) => [path.join('.'), message])
  }

  it('refuses a username the database has, on the username, exactly as written', () => {
    expect(refusals(' reports ')).toEqual([['username', USER_NAME_TAKEN]])
    expect(refusals('Reports')).toEqual([])
  })

  it('refuses a username another user listed for that database has', () => {
    const listed = [draftOn(onOld('db-1', 'other')), draftOn(onOld('db-1', 'editor'))]

    expect(refusals('editor', listed)).toEqual([['username', USERNAME_DRAFT_TWICE]])
    expect(refusals('viewer', listed)).toEqual([])
  })

  it('takes a username listed for another database, or for a new one', () => {
    expect(refusals('editor', [draftOn(onOld('db-2', 'editor')), draftOn(onNew('ins-1', 'shop', 'editor'))])).toEqual([])
  })

  it('keeps the rules of an account', () => {
    expect(refusals('')).toEqual([['username', 'Enter the username.']])
  })
})

describe('the draft refusals of Qdrant', () => {
  const typed = { username: 'app', authDatabase: '', hostPattern: '', password: '', notes: '' }

  it('speak of API keys and collections', () => {
    const parsed = draftUserSchema('QDRANT', DATABASE, []).safeParse(typed)
    const instance = { id: 'ins-1', engine: 'QDRANT' as const, appDatabases: [{ name: 'docs' }] }

    expect(parsed.error?.issues.map(({ message }) => message)).toEqual([
      'An API key with this name already exists on the collection. Choose another key name.'
    ])
    expect(newDatabaseClash(instance, 'docs', [])).toBe(
      'A collection with this name already exists on the instance. Choose another name.'
    )
    expect(newDatabaseClash(instance, 'notes', [draftOn(onNew('ins-1', 'notes'))])).toBe(
      'Another new API key here already makes a collection with that name. Add a second API key to it once the subdomain exists.'
    )
  })
})

describe('newDatabaseClash', () => {
  const instance = { id: 'ins-1', engine: 'POSTGRES' as const, appDatabases: [{ name: 'blog' }, { name: 'shop' }] }

  it('takes a name no database of the instance and no listed user has', () => {
    const listed = [draftOn(onOld('db-1')), draftOn(onNew('ins-2', 'catalog')), draftOn(onNew('ins-1', 'archive'))]

    expect(newDatabaseClash(instance, 'catalog', listed)).toBeNull()
    expect(newDatabaseClash(instance, 'Shop', [])).toBeNull()
  })

  it('refuses the name of a database the instance has', () => {
    expect(newDatabaseClash(instance, 'shop', [])).toBe(DATABASE_NAME_TAKEN)
  })

  it('refuses the name another listed user already makes on this instance', () => {
    const listed = [draftOn(onOld('db-1')), draftOn(onNew('ins-1', 'catalog'))]

    expect(newDatabaseClash(instance, 'catalog', listed)).toBe(DATABASE_DRAFT_TWICE)
  })
})

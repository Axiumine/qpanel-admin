import { describe, expect, it } from 'vitest'

import type { ConnectionInstance } from '@/connection/describe'
import { accountSource, userSource } from '@/connection/sources'

const instance: ConnectionInstance = {
  engine: 'POSTGRES',
  topology: 'STANDALONE',
  replicaSetName: null,
  tls: false,
  srvHost: null,
  params: { sslmode: 'require' },
  nodes: [{ host: 'db1.example.test', port: 5432, position: 0, nodeRole: null }]
}

describe('accountSource', () => {
  it('is a management account: connects to the instance, so no database, with the authentication database it has', () => {
    expect(
      accountSource({
        username: 'root',
        authDatabase: 'admin',
        hostPattern: null,
        roles: ['root'],
        secretId: 'sec-1',
        instance
      })
    ).toEqual({
      instance,
      database: null,
      user: { username: 'root', hostPattern: null, authDatabase: 'admin', roles: ['root'] },
      secretId: 'sec-1'
    })
  })

  it('says no secret when none is stored, and drops what a result carries beyond the fields it needs', () => {
    const answered = {
      id: 'acc-1',
      username: 'root',
      authDatabase: null,
      hostPattern: '%',
      roles: [],
      secretId: null,
      instance
    }
    const source = accountSource(answered)

    expect(source.secretId).toBeNull()
    expect(source.user).toEqual({ username: 'root', hostPattern: '%', authDatabase: null, roles: [] })
    expect(JSON.stringify(source)).not.toContain('acc-1')
  })
})

describe('userSource', () => {
  it('is an application user: connects to its database, with the authentication database it has', () => {
    expect(
      userSource({
        username: 'app',
        authDatabase: 'admin',
        hostPattern: '10.0.%',
        roles: ['SELECT'],
        secretId: 'sec-2',
        appDatabase: { name: 'shop', instance }
      })
    ).toEqual({
      instance,
      database: 'shop',
      user: { username: 'app', hostPattern: '10.0.%', authDatabase: 'admin', roles: ['SELECT'] },
      secretId: 'sec-2'
    })
  })

  it('says no secret when none is stored, and drops what a result carries beyond the fields it needs', () => {
    const answered = {
      id: 'usr-1',
      username: 'app',
      authDatabase: null,
      hostPattern: null,
      roles: [],
      secretId: null,
      appDatabase: { name: '3', instance }
    }
    const source = userSource(answered)

    expect(source.secretId).toBeNull()
    expect(source.database).toBe('3')
    expect(JSON.stringify(source)).not.toContain('usr-1')
  })
})

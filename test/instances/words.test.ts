import { describe, expect, it } from 'vitest'

import { ENGINES } from '@/instances/engines'
import { capitalised, ENGINE_WORDS, PLAIN_WORDS } from '@/instances/words'

describe('the words of an engine', () => {
  it('are the plain ones for every engine but Qdrant, which has keys and collections', () => {
    expect(ENGINES.filter((engine) => ENGINE_WORDS[engine] !== PLAIN_WORDS)).toEqual(['QDRANT'])
    expect(Object.keys(ENGINE_WORDS).sort()).toEqual([...ENGINES].sort())
  })

  it('say a username, a password, a user and a database', () => {
    expect(PLAIN_WORDS).toEqual({
      nameLabel: 'Username',
      name: 'username',
      connectionName: 'user name',
      secretLabel: 'Password',
      secret: 'password',
      aSecret: 'A password',
      userSecret: 'user password',
      user: 'user',
      users: 'users',
      aUser: 'a user',
      userColumn: 'User',
      databaseUsers: 'database users',
      userDeletion: 'The user, its stored password',
      usersDeletion: 'its users, their stored passwords',
      database: 'database',
      databases: 'databases',
      databaseLabel: 'Database',
      databasesTitle: 'Application databases'
    })
  })

  it('say a key name, an API key and a collection for Qdrant', () => {
    expect(ENGINE_WORDS.QDRANT).toEqual({
      nameLabel: 'Key name',
      name: 'key name',
      connectionName: 'key name',
      secretLabel: 'API key',
      secret: 'API key',
      aSecret: 'An API key',
      userSecret: 'API key',
      user: 'API key',
      users: 'API keys',
      aUser: 'an API key',
      userColumn: 'Key name',
      databaseUsers: 'API keys',
      userDeletion: 'The API key',
      usersDeletion: 'its API keys',
      database: 'collection',
      databases: 'collections',
      databaseLabel: 'Collection',
      databasesTitle: 'Collections'
    })
  })

  it('start a sentence with a capital and leave the rest', () => {
    expect([capitalised('users'), capitalised('API keys')]).toEqual(['Users', 'API keys'])
  })
})

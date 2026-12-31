import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  CONNECTION_GONE,
  CONNECTION_LOAD_UNAVAILABLE,
  CONNECTION_UNWRITABLE,
  connectionLoadFailure,
  CREATED_NOT_LINKED,
  DATABASE_DELETE_UNAVAILABLE,
  DATABASE_GONE,
  DATABASE_NAME_TAKEN,
  DATABASE_REFUSED,
  DATABASE_SAVE_UNAVAILABLE,
  databaseCreateFailure,
  databaseDeleteFailure,
  DATABASES_LOAD_UNAVAILABLE,
  databaseSentences,
  databaseUpdateFailure,
  LINK_GONE,
  LINK_UNAVAILABLE,
  linkFailure,
  UNLINK_UNAVAILABLE,
  unlinkFailure,
  USER_DELETE_UNAVAILABLE,
  USER_GONE,
  USER_NAME_TAKEN,
  USER_REFUSED,
  USER_SAVE_UNAVAILABLE,
  userCreateFailure,
  userDeleteFailure,
  userUpdateFailure
} from '@/databases/messages'
import { INSTANCE_GONE } from '@/instances/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the database sentences', () => {
  it('are fixed text', () => {
    expect(DATABASE_GONE).toBe('This database no longer exists. Reload the page.')
    expect(DATABASE_REFUSED).toBe('The database was not saved: its name was refused. Change it and save again.')
    expect(DATABASE_NAME_TAKEN).toBe('A database with this name already exists on the instance. Choose another name.')
    expect(DATABASE_SAVE_UNAVAILABLE).toBe('Could not save the database. Try again in a moment.')
    expect(DATABASE_DELETE_UNAVAILABLE).toBe('Could not delete the database. Try again in a moment.')
    expect(USER_GONE).toBe('This user no longer exists. Reload the page.')
    expect(USER_REFUSED).toBe('The user was not saved: a value was refused. Check the fields and save again.')
    expect(USER_NAME_TAKEN).toBe('A user with this name already exists on the database. Choose another username.')
    expect(USER_SAVE_UNAVAILABLE).toBe('Could not save the user. Try again in a moment.')
    expect(USER_DELETE_UNAVAILABLE).toBe('Could not delete the user. Try again in a moment.')
    expect(LINK_GONE).toBe('The subdomain or the user no longer exists. Reload the page.')
    expect(LINK_UNAVAILABLE).toBe('Could not link the user. Try again in a moment.')
    expect(UNLINK_UNAVAILABLE).toBe('Could not unlink the user. Try again in a moment.')
    expect(CREATED_NOT_LINKED).toBe('The user was created, but it could not be linked. Link it with "Link existing user".')
    expect(DATABASES_LOAD_UNAVAILABLE).toBe('Could not load the databases of the instance. Try again in a moment.')
    expect(CONNECTION_GONE).toBe('This user no longer exists, so there is nothing to connect to.')
    expect(CONNECTION_LOAD_UNAVAILABLE).toBe('Could not load the connection details. Try again in a moment.')
    expect(CONNECTION_UNWRITABLE).toBe('These connection details cannot be written. Check the instance and the user name.')
  })
})

describe('the sentences of Qdrant', () => {
  it('speak of collections and API keys', () => {
    expect(databaseSentences('QDRANT')).toEqual({
      databaseGone: 'This collection no longer exists. Reload the page.',
      databaseRefused: 'The collection was not saved: its name was refused. Change it and save again.',
      databaseNameTaken: 'A collection with this name already exists on the instance. Choose another name.',
      databaseSaveUnavailable: 'Could not save the collection. Try again in a moment.',
      databaseDeleteUnavailable: 'Could not delete the collection. Try again in a moment.',
      userGone: 'This API key no longer exists. Reload the page.',
      userRefused: 'The API key was not saved: a value was refused. Check the fields and save again.',
      userNameTaken: 'An API key with this name already exists on the collection. Choose another key name.',
      userSaveUnavailable: 'Could not save the API key. Try again in a moment.',
      userDeleteUnavailable: 'Could not delete the API key. Try again in a moment.',
      connectionUnwritable: 'These connection details cannot be written. Check the instance and the key name.'
    })
  })

  it('are the ones each refusal answers', () => {
    const sentences = databaseSentences('QDRANT')

    expect(databaseCreateFailure(coded('CONFLICT'), 'QDRANT')).toBe(sentences.databaseNameTaken)
    expect(databaseUpdateFailure(coded('NOT_FOUND'), 'QDRANT')).toBe(sentences.databaseGone)
    expect(databaseDeleteFailure(coded('INTERNAL'), 'QDRANT')).toBe(sentences.databaseDeleteUnavailable)
    expect(userCreateFailure(coded('CONFLICT'), 'QDRANT')).toBe(sentences.userNameTaken)
    expect(userUpdateFailure(coded('NOT_FOUND'), 'QDRANT')).toBe(sentences.userGone)
    expect(userDeleteFailure(coded('INTERNAL'), 'QDRANT')).toBe(sentences.userDeleteUnavailable)
  })
})

describe('databaseCreateFailure', () => {
  it.each([
    ['BAD_USER_INPUT', DATABASE_REFUSED],
    ['CONFLICT', DATABASE_NAME_TAKEN],
    ['NOT_FOUND', INSTANCE_GONE],
    ['INTERNAL', DATABASE_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(databaseCreateFailure(coded(code), 'MONGODB')).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(databaseCreateFailure(error, 'MONGODB')).toBe(DATABASE_SAVE_UNAVAILABLE)
  })
})

describe('databaseUpdateFailure', () => {
  it.each([
    ['BAD_USER_INPUT', DATABASE_REFUSED],
    ['CONFLICT', DATABASE_NAME_TAKEN],
    ['NOT_FOUND', DATABASE_GONE],
    ['INTERNAL', DATABASE_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(databaseUpdateFailure(coded(code), 'MONGODB')).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(databaseUpdateFailure(error, 'MONGODB')).toBe(DATABASE_SAVE_UNAVAILABLE)
  })
})

describe('databaseDeleteFailure', () => {
  it.each([
    ['NOT_FOUND', DATABASE_GONE],
    ['CONFLICT', DATABASE_DELETE_UNAVAILABLE],
    ['INTERNAL', DATABASE_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(databaseDeleteFailure(coded(code), 'MONGODB')).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(databaseDeleteFailure(error, 'MONGODB')).toBe(DATABASE_DELETE_UNAVAILABLE)
  })
})

describe('userCreateFailure', () => {
  it.each([
    ['BAD_USER_INPUT', USER_REFUSED],
    ['CONFLICT', USER_NAME_TAKEN],
    ['NOT_FOUND', DATABASE_GONE],
    ['INTERNAL', USER_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(userCreateFailure(coded(code), 'MONGODB')).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(userCreateFailure(error, 'MONGODB')).toBe(USER_SAVE_UNAVAILABLE)
  })
})

describe('userUpdateFailure', () => {
  it.each([
    ['BAD_USER_INPUT', USER_REFUSED],
    ['CONFLICT', USER_NAME_TAKEN],
    ['NOT_FOUND', USER_GONE],
    ['INTERNAL', USER_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(userUpdateFailure(coded(code), 'MONGODB')).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(userUpdateFailure(error, 'MONGODB')).toBe(USER_SAVE_UNAVAILABLE)
  })
})

describe('userDeleteFailure', () => {
  it.each([
    ['NOT_FOUND', USER_GONE],
    ['CONFLICT', USER_DELETE_UNAVAILABLE],
    ['INTERNAL', USER_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(userDeleteFailure(coded(code), 'MONGODB')).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(userDeleteFailure(error, 'MONGODB')).toBe(USER_DELETE_UNAVAILABLE)
  })
})

describe('linkFailure and unlinkFailure', () => {
  it.each([
    ['NOT_FOUND', LINK_GONE, LINK_GONE],
    ['BAD_USER_INPUT', LINK_UNAVAILABLE, UNLINK_UNAVAILABLE],
    ['INTERNAL', LINK_UNAVAILABLE, UNLINK_UNAVAILABLE]
  ])('answer %s with their own sentences', (code, link, unlink) => {
    expect(linkFailure(coded(code))).toBe(link)
    expect(unlinkFailure(coded(code))).toBe(unlink)
  })

  it.each([unreachable, undefined])('say "could not" when there is no code', (error) => {
    expect(linkFailure(error)).toBe(LINK_UNAVAILABLE)
    expect(unlinkFailure(error)).toBe(UNLINK_UNAVAILABLE)
  })
})

describe('connectionLoadFailure', () => {
  it.each([
    ['NOT_FOUND', CONNECTION_GONE],
    ['INTERNAL', CONNECTION_LOAD_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(connectionLoadFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not load" when there is no code', (error) => {
    expect(connectionLoadFailure(error)).toBe(CONNECTION_LOAD_UNAVAILABLE)
  })
})

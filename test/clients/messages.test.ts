import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  CLIENT_ARCHIVE_UNAVAILABLE,
  CLIENT_DELETE_UNAVAILABLE,
  CLIENT_GONE,
  CLIENT_HOLDS_DOMAINS,
  CLIENT_LOAD_UNAVAILABLE,
  CLIENT_REFUSED,
  CLIENT_SAVE_UNAVAILABLE,
  CLIENT_UNARCHIVE_UNAVAILABLE,
  clientArchiveFailure,
  clientDeleteFailure,
  clientLoadFailure,
  CLIENTS_LOAD_UNAVAILABLE,
  clientSaveFailure,
  clientUnarchiveFailure,
  NOTE_DELETE_UNAVAILABLE,
  NOTE_GONE,
  NOTE_REFUSED,
  NOTE_SAVE_UNAVAILABLE,
  noteDeleteFailure,
  noteSaveFailure
} from '@/clients/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the client sentences', () => {
  it('are fixed text', () => {
    expect(CLIENTS_LOAD_UNAVAILABLE).toBe('Could not load the clients. Try again in a moment.')
    expect(CLIENT_LOAD_UNAVAILABLE).toBe('Could not load the client. Try again in a moment.')
    expect(CLIENT_GONE).toBe('This client no longer exists. Reload the page.')
    expect(CLIENT_REFUSED).toBe('The client was not saved: a value was refused. Check the fields and save again.')
    expect(CLIENT_SAVE_UNAVAILABLE).toBe('Could not save the client. Try again in a moment.')
    expect(CLIENT_HOLDS_DOMAINS).toBe('This client holds domains: archive it instead.')
    expect(CLIENT_DELETE_UNAVAILABLE).toBe('Could not delete the client. Try again in a moment.')
    expect(CLIENT_ARCHIVE_UNAVAILABLE).toBe('Could not archive the client. Try again in a moment.')
    expect(CLIENT_UNARCHIVE_UNAVAILABLE).toBe('Could not unarchive the client. Try again in a moment.')
    expect(NOTE_GONE).toBe('This note no longer exists. Reload the page.')
    expect(NOTE_REFUSED).toBe('The note was not saved: it must have 1 to 10000 characters.')
    expect(NOTE_SAVE_UNAVAILABLE).toBe('Could not save the note. Try again in a moment.')
    expect(NOTE_DELETE_UNAVAILABLE).toBe('Could not delete the note. Try again in a moment.')
  })
})

describe('clientLoadFailure', () => {
  it('says a row that is gone is gone', () => {
    expect(clientLoadFailure(coded('NOT_FOUND'))).toBe(CLIENT_GONE)
  })

  it.each([coded('INTERNAL'), coded('CONFLICT'), unreachable, undefined])('says "could not load" for anything else', (error) => {
    expect(clientLoadFailure(error)).toBe(CLIENT_LOAD_UNAVAILABLE)
  })
})

describe('clientSaveFailure', () => {
  it.each([
    ['BAD_USER_INPUT', CLIENT_REFUSED],
    ['NOT_FOUND', CLIENT_GONE],
    ['CONFLICT', CLIENT_SAVE_UNAVAILABLE],
    ['INTERNAL', CLIENT_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(clientSaveFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(clientSaveFailure(error)).toBe(CLIENT_SAVE_UNAVAILABLE)
  })
})

describe('clientDeleteFailure', () => {
  it.each([
    ['CONFLICT', CLIENT_HOLDS_DOMAINS],
    ['NOT_FOUND', CLIENT_GONE],
    ['BAD_USER_INPUT', CLIENT_DELETE_UNAVAILABLE],
    ['INTERNAL', CLIENT_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(clientDeleteFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(clientDeleteFailure(error)).toBe(CLIENT_DELETE_UNAVAILABLE)
  })
})

describe('clientArchiveFailure and clientUnarchiveFailure', () => {
  it('say a client that is gone is gone', () => {
    expect(clientArchiveFailure(coded('NOT_FOUND'))).toBe(CLIENT_GONE)
    expect(clientUnarchiveFailure(coded('NOT_FOUND'))).toBe(CLIENT_GONE)
  })

  it.each([coded('INTERNAL'), coded('CONFLICT'), unreachable, undefined])('say "could not" for anything else', (error) => {
    expect(clientArchiveFailure(error)).toBe(CLIENT_ARCHIVE_UNAVAILABLE)
    expect(clientUnarchiveFailure(error)).toBe(CLIENT_UNARCHIVE_UNAVAILABLE)
  })
})

describe('noteSaveFailure', () => {
  it.each([
    ['BAD_USER_INPUT', NOTE_REFUSED],
    ['NOT_FOUND', NOTE_GONE],
    ['INTERNAL', NOTE_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(noteSaveFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(noteSaveFailure(error)).toBe(NOTE_SAVE_UNAVAILABLE)
  })
})

describe('noteDeleteFailure', () => {
  it('says a note that is gone is gone', () => {
    expect(noteDeleteFailure(coded('NOT_FOUND'))).toBe(NOTE_GONE)
  })

  it.each([coded('INTERNAL'), coded('BAD_USER_INPUT'), unreachable, undefined])(
    'says "could not delete" for anything else',
    (error) => {
      expect(noteDeleteFailure(error)).toBe(NOTE_DELETE_UNAVAILABLE)
    }
  )
})

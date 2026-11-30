import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import { DATACENTER_GONE } from '@/datacenters/messages'
import { EMPTY_SERVER, serverToFormInput } from '@/servers/form'
import {
  SERVER_DELETE_UNAVAILABLE,
  SERVER_GONE,
  SERVER_IN_USE,
  SERVER_NAME_TAKEN,
  SERVER_OPTIONS_UNAVAILABLE,
  SERVER_REFUSED,
  SERVER_SAVE_UNAVAILABLE,
  serverCreateFailure,
  serverDeleteFailure,
  SERVERS_LOAD_UNAVAILABLE,
  serverUpdateFailure
} from '@/servers/messages'
import { serverLabel } from '@/servers/options'
import { SERVER_NAME_MAX, serverSchema } from '@/servers/schemas'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })
const issuesOf = (result: ReturnType<typeof serverSchema.safeParse>) =>
  result.error?.issues.map((issue) => [issue.path.join('.'), issue.message])

describe('the server sentences', () => {
  it('are fixed text', () => {
    expect(SERVERS_LOAD_UNAVAILABLE).toBe('Could not load the servers. Try again in a moment.')
    expect(SERVER_GONE).toBe('This server no longer exists.')
    expect(SERVER_REFUSED).toBe('The server was refused: check the fields.')
    expect(SERVER_NAME_TAKEN).toBe('This datacenter already has a server of that name.')
    expect(SERVER_SAVE_UNAVAILABLE).toBe('Could not save the server. Try again in a moment.')
    expect(SERVER_IN_USE).toBe('A service still runs on this server, or another server is reached through it.')
    expect(SERVER_DELETE_UNAVAILABLE).toBe('Could not delete the server. Try again in a moment.')
    expect(SERVER_OPTIONS_UNAVAILABLE).toBe('Could not load the servers to choose from. Try again in a moment.')
  })

  it.each([
    ['BAD_USER_INPUT', SERVER_REFUSED],
    ['CONFLICT', SERVER_NAME_TAKEN],
    ['NOT_FOUND', DATACENTER_GONE],
    ['INTERNAL', SERVER_SAVE_UNAVAILABLE]
  ])('say, for a server that is created, %s as its own sentence: a NOT_FOUND is the datacenter', (code, sentence) => {
    expect(serverCreateFailure(coded(code))).toBe(sentence)
  })

  it.each([
    ['BAD_USER_INPUT', SERVER_REFUSED],
    ['CONFLICT', SERVER_NAME_TAKEN],
    ['NOT_FOUND', SERVER_GONE],
    ['INTERNAL', SERVER_SAVE_UNAVAILABLE]
  ])('say, for a server that is changed, %s as its own sentence: a NOT_FOUND is the server', (code, sentence) => {
    expect(serverUpdateFailure(coded(code))).toBe(sentence)
  })

  it.each([
    ['CONFLICT', SERVER_IN_USE],
    ['NOT_FOUND', SERVER_GONE],
    ['BAD_USER_INPUT', SERVER_DELETE_UNAVAILABLE]
  ])('say, for a delete, %s as its own sentence', (code, sentence) => {
    expect(serverDeleteFailure(coded(code))).toBe(sentence)
  })

  it('say it could not be done when the service cannot be reached, or says nothing', () => {
    expect(serverCreateFailure(unreachable)).toBe(SERVER_SAVE_UNAVAILABLE)
    expect(serverUpdateFailure(undefined)).toBe(SERVER_SAVE_UNAVAILABLE)
    expect(serverDeleteFailure(undefined)).toBe(SERVER_DELETE_UNAVAILABLE)
  })
})

describe('serverSchema', () => {
  it('trims the name and the notes, and reads blank notes as null', () => {
    expect(serverSchema.safeParse({ name: ' web-1 ', notes: ' Rack 3. ' }).data).toEqual({ name: 'web-1', notes: 'Rack 3.' })
    expect(serverSchema.safeParse({ name: 'web-1', notes: '  ' }).data).toEqual({ name: 'web-1', notes: null })
  })

  it('asks for the name, 100 characters at most', () => {
    expect(SERVER_NAME_MAX).toBe(100)
    expect(issuesOf(serverSchema.safeParse({ name: ' ', notes: '' }))).toEqual([['name', 'Enter the server name.']])
    expect(serverSchema.safeParse({ name: 'n'.repeat(100), notes: '' }).success).toBe(true)
    expect(issuesOf(serverSchema.safeParse({ name: 'n'.repeat(101), notes: '' }))).toEqual([
      ['name', 'The name is at most 100 characters.']
    ])
  })

  it('holds the notes to 10000 characters', () => {
    expect(serverSchema.safeParse({ name: 'web', notes: 'n'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(serverSchema.safeParse({ name: 'web', notes: 'n'.repeat(10_001) }))).toEqual([
      ['notes', 'Use at most 10000 characters.']
    ])
  })
})

describe('the server form', () => {
  it('starts empty for a server that does not exist yet', () => {
    expect(EMPTY_SERVER).toEqual({ name: '', notes: '' })
  })

  it('starts on what is saved, with a blank where there are no notes', () => {
    expect(serverToFormInput({ name: 'web-1', notes: 'Rack 3.' })).toEqual({ name: 'web-1', notes: 'Rack 3.' })
    expect(serverToFormInput({ name: 'web-1', notes: null })).toEqual({ name: 'web-1', notes: '' })
    expect(serverToFormInput({ name: 'web-1' })).toEqual({ name: 'web-1', notes: '' })
  })
})

describe('serverLabel', () => {
  it('names a server with its datacenter', () => {
    expect(serverLabel({ name: 'web-1', datacenterName: 'Falkenstein' })).toBe('web-1 (Falkenstein)')
  })
})

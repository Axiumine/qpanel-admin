import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  DATACENTERS_FILTER_UNAVAILABLE,
  INSTANCE_DELETE_UNAVAILABLE,
  INSTANCE_GONE,
  INSTANCE_IN_USE,
  INSTANCE_LOAD_UNAVAILABLE,
  INSTANCE_NAME_TAKEN,
  INSTANCE_REFUSED,
  INSTANCE_SAVE_UNAVAILABLE,
  instanceDeleteFailure,
  instanceLoadFailure,
  INSTANCES_LOAD_UNAVAILABLE,
  instanceSaveFailure
} from '@/instances/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the instance sentences', () => {
  it('are fixed text', () => {
    expect(INSTANCES_LOAD_UNAVAILABLE).toBe('Could not load the instances. Try again in a moment.')
    expect(INSTANCE_LOAD_UNAVAILABLE).toBe('Could not load the instance. Try again in a moment.')
    expect(INSTANCE_GONE).toBe('This instance no longer exists. Reload the page.')
    expect(INSTANCE_REFUSED).toBe(
      'The instance was not saved: a value was refused. Check the fields and the nodes, and save again.'
    )
    expect(INSTANCE_NAME_TAKEN).toBe('An instance with this name already exists. Choose another name.')
    expect(INSTANCE_SAVE_UNAVAILABLE).toBe('Could not save the instance. Try again in a moment.')
    expect(INSTANCE_IN_USE).toBe('An application database still uses this instance. Delete the database first.')
    expect(INSTANCE_DELETE_UNAVAILABLE).toBe('Could not delete the instance. Try again in a moment.')
    expect(DATACENTERS_FILTER_UNAVAILABLE).toBe('Could not load the datacenters to filter by. Try again in a moment.')
  })
})

describe('instanceLoadFailure', () => {
  it('says a row that is gone is gone', () => {
    expect(instanceLoadFailure(coded('NOT_FOUND'))).toBe(INSTANCE_GONE)
  })

  it.each([coded('INTERNAL'), coded('BAD_USER_INPUT'), unreachable, undefined])(
    'says "could not load" for anything else',
    (error) => {
      expect(instanceLoadFailure(error)).toBe(INSTANCE_LOAD_UNAVAILABLE)
    }
  )
})

describe('instanceSaveFailure', () => {
  it.each([
    ['BAD_USER_INPUT', INSTANCE_REFUSED],
    ['CONFLICT', INSTANCE_NAME_TAKEN],
    ['NOT_FOUND', INSTANCE_GONE],
    ['INTERNAL', INSTANCE_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(instanceSaveFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(instanceSaveFailure(error)).toBe(INSTANCE_SAVE_UNAVAILABLE)
  })
})

describe('instanceDeleteFailure', () => {
  it.each([
    ['CONFLICT', INSTANCE_IN_USE],
    ['NOT_FOUND', INSTANCE_GONE],
    ['BAD_USER_INPUT', INSTANCE_DELETE_UNAVAILABLE],
    ['INTERNAL', INSTANCE_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(instanceDeleteFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(instanceDeleteFailure(error)).toBe(INSTANCE_DELETE_UNAVAILABLE)
  })
})

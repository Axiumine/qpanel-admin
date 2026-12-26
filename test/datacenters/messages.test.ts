import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  DATACENTER_DELETE_UNAVAILABLE,
  DATACENTER_GONE,
  DATACENTER_IN_USE,
  DATACENTER_LOAD_UNAVAILABLE,
  DATACENTER_MAP_UNAVAILABLE,
  DATACENTER_NAME_TAKEN,
  DATACENTER_OPTIONS_UNAVAILABLE,
  DATACENTER_REFUSED,
  DATACENTER_SAVE_UNAVAILABLE,
  datacenterDeleteFailure,
  datacenterLoadFailure,
  DATACENTERS_LOAD_UNAVAILABLE,
  datacenterSaveFailure,
  MAP_VIEW_SAVE_UNAVAILABLE
} from '@/datacenters/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the datacenter sentences', () => {
  it('are fixed text', () => {
    expect(DATACENTERS_LOAD_UNAVAILABLE).toBe('Could not load the datacenters. Try again in a moment.')
    expect(DATACENTER_LOAD_UNAVAILABLE).toBe('Could not load the datacenter. Try again in a moment.')
    expect(DATACENTER_GONE).toBe('This datacenter no longer exists. Reload the page.')
    expect(DATACENTER_REFUSED).toBe('The datacenter was not saved: a value was refused. Check the fields and save again.')
    expect(DATACENTER_NAME_TAKEN).toBe('A datacenter with this name already exists. Choose another name.')
    expect(DATACENTER_SAVE_UNAVAILABLE).toBe('Could not save the datacenter. Try again in a moment.')
    expect(DATACENTER_IN_USE).toBe('This datacenter still hosts instance nodes or servers. Move or delete them first.')
    expect(DATACENTER_DELETE_UNAVAILABLE).toBe('Could not delete the datacenter. Try again in a moment.')
    expect(DATACENTER_OPTIONS_UNAVAILABLE).toBe('Could not load the datacenters to choose from. Try again in a moment.')
    expect(DATACENTER_MAP_UNAVAILABLE).toBe('Could not load the datacenter map. Try again in a moment.')
    expect(MAP_VIEW_SAVE_UNAVAILABLE).toBe('Could not save the map view. Move the map to try again.')
  })
})

describe('datacenterLoadFailure', () => {
  it('says a row that is gone is gone', () => {
    expect(datacenterLoadFailure(coded('NOT_FOUND'))).toBe(DATACENTER_GONE)
  })

  it.each([coded('INTERNAL'), coded('BAD_USER_INPUT'), unreachable, undefined])(
    'says "could not load" for anything else',
    (error) => {
      expect(datacenterLoadFailure(error)).toBe(DATACENTER_LOAD_UNAVAILABLE)
    }
  )
})

describe('datacenterSaveFailure', () => {
  it.each([
    ['BAD_USER_INPUT', DATACENTER_REFUSED],
    ['CONFLICT', DATACENTER_NAME_TAKEN],
    ['NOT_FOUND', DATACENTER_GONE],
    ['INTERNAL', DATACENTER_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(datacenterSaveFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(datacenterSaveFailure(error)).toBe(DATACENTER_SAVE_UNAVAILABLE)
  })
})

describe('datacenterDeleteFailure', () => {
  it.each([
    ['CONFLICT', DATACENTER_IN_USE],
    ['NOT_FOUND', DATACENTER_GONE],
    ['BAD_USER_INPUT', DATACENTER_DELETE_UNAVAILABLE],
    ['INTERNAL', DATACENTER_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(datacenterDeleteFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(datacenterDeleteFailure(error)).toBe(DATACENTER_DELETE_UNAVAILABLE)
  })
})

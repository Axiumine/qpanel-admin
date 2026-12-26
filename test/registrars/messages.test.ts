import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  REGISTRAR_DELETE_UNAVAILABLE,
  REGISTRAR_GONE,
  REGISTRAR_HAS_DOMAINS,
  REGISTRAR_LOAD_UNAVAILABLE,
  REGISTRAR_NAME_TAKEN,
  REGISTRAR_REFUSED,
  REGISTRAR_SAVE_UNAVAILABLE,
  registrarDeleteFailure,
  registrarLoadFailure,
  REGISTRARS_LOAD_UNAVAILABLE,
  registrarSaveFailure
} from '@/registrars/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })

describe('the registrar sentences', () => {
  it('are fixed text', () => {
    expect(REGISTRARS_LOAD_UNAVAILABLE).toBe('Could not load the registrars. Try again in a moment.')
    expect(REGISTRAR_LOAD_UNAVAILABLE).toBe('Could not load the registrar. Try again in a moment.')
    expect(REGISTRAR_GONE).toBe('This registrar no longer exists. Reload the page.')
    expect(REGISTRAR_REFUSED).toBe(
      'The registrar was not saved: check the name, the website address and the icon, and save again.'
    )
    expect(REGISTRAR_NAME_TAKEN).toBe('A registrar with this name already exists. Choose another name.')
    expect(REGISTRAR_SAVE_UNAVAILABLE).toBe('Could not save the registrar. Try again in a moment.')
    expect(REGISTRAR_HAS_DOMAINS).toBe('This registrar still has domains. Move or delete them first.')
    expect(REGISTRAR_DELETE_UNAVAILABLE).toBe('Could not delete the registrar. Try again in a moment.')
  })
})

describe('registrarLoadFailure', () => {
  it('says a row that is gone is gone', () => {
    expect(registrarLoadFailure(coded('NOT_FOUND'))).toBe(REGISTRAR_GONE)
  })

  it.each([coded('INTERNAL'), coded('BAD_USER_INPUT'), unreachable, undefined])(
    'says "could not load" for anything else',
    (error) => {
      expect(registrarLoadFailure(error)).toBe(REGISTRAR_LOAD_UNAVAILABLE)
    }
  )
})

describe('registrarSaveFailure', () => {
  it.each([
    ['BAD_USER_INPUT', REGISTRAR_REFUSED],
    ['CONFLICT', REGISTRAR_NAME_TAKEN],
    ['NOT_FOUND', REGISTRAR_GONE],
    ['INTERNAL', REGISTRAR_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(registrarSaveFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(registrarSaveFailure(error)).toBe(REGISTRAR_SAVE_UNAVAILABLE)
  })
})

describe('registrarDeleteFailure', () => {
  it.each([
    ['CONFLICT', REGISTRAR_HAS_DOMAINS],
    ['NOT_FOUND', REGISTRAR_GONE],
    ['BAD_USER_INPUT', REGISTRAR_DELETE_UNAVAILABLE],
    ['INTERNAL', REGISTRAR_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(registrarDeleteFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(registrarDeleteFailure(error)).toBe(REGISTRAR_DELETE_UNAVAILABLE)
  })
})

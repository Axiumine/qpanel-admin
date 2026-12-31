import { MASK } from '@axiumine/qpanel-common/connection/types'
import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import {
  ACCOUNT_DELETE_UNAVAILABLE,
  ACCOUNT_GONE,
  ACCOUNT_REFUSED,
  ACCOUNT_SAVE_UNAVAILABLE,
  accountCreateFailure,
  accountDeleteFailure,
  accountUpdateFailure,
  COPIED,
  COPIED_WITHOUT_PASSWORD,
  COPY_UNAVAILABLE,
  COPYING,
  nothingCopied,
  REVEAL_GONE,
  REVEAL_PASSWORD_REQUIRED,
  REVEAL_RATE_LIMITED,
  REVEAL_UNAVAILABLE,
  revealFailure,
  secretSentences
} from '@/accounts/messages'
import { INSTANCE_GONE } from '@/instances/messages'
import { ENGINE_WORDS } from '@/instances/words'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })
const unreachable = new CombinedError({ networkError: new Error('offline') })
const tooManyRequests = new CombinedError({ networkError: new Error('Too Many Requests'), response: { status: 429 } })

describe('the account sentences', () => {
  it('are fixed text', () => {
    expect(ACCOUNT_GONE).toBe('This account no longer exists. Reload the page.')
    expect(ACCOUNT_REFUSED).toBe('The account was not saved: a value was refused. Check the fields and save again.')
    expect(ACCOUNT_SAVE_UNAVAILABLE).toBe('Could not save the account. Try again in a moment.')
    expect(ACCOUNT_DELETE_UNAVAILABLE).toBe('Could not delete the account. Try again in a moment.')
    expect(REVEAL_RATE_LIMITED).toBe('Too many reveals. Wait a minute.')
    expect(REVEAL_GONE).toBe('This password is no longer stored. Reload the page.')
    expect(REVEAL_UNAVAILABLE).toBe('Could not reveal the password. Try again in a moment.')
    expect(REVEAL_PASSWORD_REQUIRED).toBe('Type your password to show a stored one.')
    expect(COPIED).toBe('Copied.')
    expect(COPY_UNAVAILABLE).toBe('Could not copy. Select the text and copy it yourself.')
    expect(COPYING).toBe('Copying…')
    expect(COPIED_WITHOUT_PASSWORD).toBe('Copied. No password is saved: replace ******** with it.')
    expect(nothingCopied(REVEAL_RATE_LIMITED)).toBe('Nothing was copied. Too many reveals. Wait a minute.')
  })
})

describe('accountCreateFailure', () => {
  it.each([
    ['BAD_USER_INPUT', ACCOUNT_REFUSED],
    ['NOT_FOUND', INSTANCE_GONE],
    ['CONFLICT', ACCOUNT_SAVE_UNAVAILABLE],
    ['INTERNAL', ACCOUNT_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(accountCreateFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(accountCreateFailure(error)).toBe(ACCOUNT_SAVE_UNAVAILABLE)
  })
})

describe('accountUpdateFailure', () => {
  it.each([
    ['BAD_USER_INPUT', ACCOUNT_REFUSED],
    ['NOT_FOUND', ACCOUNT_GONE],
    ['CONFLICT', ACCOUNT_SAVE_UNAVAILABLE],
    ['INTERNAL', ACCOUNT_SAVE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(accountUpdateFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not save" when there is no code', (error) => {
    expect(accountUpdateFailure(error)).toBe(ACCOUNT_SAVE_UNAVAILABLE)
  })
})

describe('accountDeleteFailure', () => {
  it.each([
    ['NOT_FOUND', ACCOUNT_GONE],
    ['BAD_USER_INPUT', ACCOUNT_DELETE_UNAVAILABLE],
    ['INTERNAL', ACCOUNT_DELETE_UNAVAILABLE]
  ])('answers %s with its own sentence', (code, sentence) => {
    expect(accountDeleteFailure(coded(code))).toBe(sentence)
  })

  it.each([unreachable, undefined])('says "could not delete" when there is no code', (error) => {
    expect(accountDeleteFailure(error)).toBe(ACCOUNT_DELETE_UNAVAILABLE)
  })
})

describe('revealFailure', () => {
  it('says "wait a minute" for the service rate limit and for a 429 of the edge', () => {
    expect(revealFailure(coded('RATE_LIMITED'))).toBe(REVEAL_RATE_LIMITED)
    expect(revealFailure(tooManyRequests)).toBe(REVEAL_RATE_LIMITED)
  })

  it('says the password is needed when the admin gave up typing it', () => {
    expect(revealFailure(coded('PASSWORD_REQUIRED'))).toBe(REVEAL_PASSWORD_REQUIRED)
  })

  it('says a secret that is gone is gone', () => {
    expect(revealFailure(coded('NOT_FOUND'))).toBe(REVEAL_GONE)
  })

  it.each([coded('INTERNAL'), coded('BAD_USER_INPUT'), coded('CONFLICT'), unreachable, undefined])(
    'says only "could not reveal" for anything else',
    (error) => {
      expect(revealFailure(error)).toBe(REVEAL_UNAVAILABLE)
    }
  )

  it('never repeats the text of the service', () => {
    expect(revealFailure(coded('RATE_LIMITED'))).not.toContain('a message of the service')
    expect(revealFailure(coded('INTERNAL'))).not.toContain('a message of the service')
  })
})

describe('the sentences about a Qdrant API key', () => {
  it('never say password', () => {
    expect(secretSentences(ENGINE_WORDS.QDRANT)).toEqual({
      gone: 'This API key is no longer stored. Reload the page.',
      unavailable: 'Could not reveal the API key. Try again in a moment.',
      copied: 'API key copied.',
      none: 'No API key stored',
      copiedWithout: `Copied. No API key is saved: replace ${MASK} with it.`
    })
  })
})

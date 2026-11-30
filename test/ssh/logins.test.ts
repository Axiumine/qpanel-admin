import { describe, expect, it } from 'vitest'

import {
  addLogin,
  addStep,
  canAddLogin,
  canAddStep,
  CATALOGUE_METHOD,
  DEFAULT_LOGINS,
  describeLogin,
  type Logins,
  loginsProblem,
  methodLabel,
  METHODS,
  moveStepUp,
  removeLogin,
  removeStep
} from '@/ssh/logins'

describe('the methods', () => {
  it('are the three of the service, in this order, each with the library name and label', () => {
    expect(METHODS).toStrictEqual(['PUBLICKEY', 'PASSWORD', 'KEYBOARD_INTERACTIVE'])
    expect(CATALOGUE_METHOD).toStrictEqual({
      PUBLICKEY: 'publickey',
      PASSWORD: 'password',
      KEYBOARD_INTERACTIVE: 'keyboard-interactive'
    })
    expect(METHODS.map(methodLabel)).toStrictEqual(['Public key', 'Password', 'One-time code'])
  })

  it('start a new user with a public key alone', () => {
    expect(DEFAULT_LOGINS).toStrictEqual([['PUBLICKEY']])
  })

  it('describe a way in the order of its steps', () => {
    expect(describeLogin(['PUBLICKEY'])).toBe('Public key')
    expect(describeLogin(['KEYBOARD_INTERACTIVE', 'PASSWORD'])).toBe('One-time code, then password')
  })
})

describe('what can be added', () => {
  it('lets a public key be asked again, and a password or a code once', () => {
    expect(canAddStep(['PUBLICKEY'], 'PUBLICKEY')).toBe(true)
    expect(canAddStep(['PUBLICKEY'], 'PASSWORD')).toBe(true)
    expect(canAddStep(['PASSWORD'], 'PASSWORD')).toBe(false)
    expect(canAddStep(['KEYBOARD_INTERACTIVE'], 'KEYBOARD_INTERACTIVE')).toBe(false)
  })

  it('stops at four steps', () => {
    expect(canAddStep(['PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY'], 'PUBLICKEY')).toBe(true)
    expect(canAddStep(['PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY'], 'PUBLICKEY')).toBe(false)
  })

  it('stops at eight ways', () => {
    const ways = (count: number): Logins => Array.from({ length: count }, () => ['PUBLICKEY'])

    expect(canAddLogin(ways(7))).toBe(true)
    expect(canAddLogin(ways(8))).toBe(false)
  })
})

describe('the edits', () => {
  const logins: Logins = [['PUBLICKEY'], ['PASSWORD', 'KEYBOARD_INTERACTIVE', 'PUBLICKEY']]

  it('add an empty way at the end, and remove one', () => {
    expect(addLogin(logins)).toStrictEqual([...logins, []])
    expect(removeLogin(logins, 0)).toStrictEqual([logins[1]])
    expect(removeLogin(logins, 1)).toStrictEqual([logins[0]])
  })

  it('add a step at the end of one way, and remove one', () => {
    expect(addStep(logins, 0, 'PASSWORD')).toStrictEqual([['PUBLICKEY', 'PASSWORD'], logins[1]])
    expect(removeStep(logins, 1, 1)).toStrictEqual([logins[0], ['PASSWORD', 'PUBLICKEY']])
  })

  it('move a step before the one before it', () => {
    expect(moveStepUp(logins, 1, 1)).toStrictEqual([logins[0], ['KEYBOARD_INTERACTIVE', 'PASSWORD', 'PUBLICKEY']])
    expect(moveStepUp(logins, 1, 2)).toStrictEqual([logins[0], ['PASSWORD', 'PUBLICKEY', 'KEYBOARD_INTERACTIVE']])
  })

  it('leave what they were given as it was', () => {
    moveStepUp(logins, 1, 1)
    addStep(logins, 0, 'PASSWORD')

    expect(logins).toStrictEqual([['PUBLICKEY'], ['PASSWORD', 'KEYBOARD_INTERACTIVE', 'PUBLICKEY']])
  })
})

describe('loginsProblem', () => {
  it('says nothing of ways that can be saved', () => {
    expect(loginsProblem([['PUBLICKEY', 'PASSWORD'], ['KEYBOARD_INTERACTIVE']])).toBeNull()
  })

  it.each<[Logins, string]>([
    [[], 'Add at least one way to log in.'],
    [Array.from({ length: 9 }, () => ['PUBLICKEY'] as const), 'At most 8 ways to log in.'],
    [[['PASSWORD'], []], 'Every way to log in needs at least one step.'],
    [[['PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY']], 'At most 4 steps in one way to log in.'],
    [[['PASSWORD', 'PASSWORD']], 'A password or a one-time code is asked once in one way to log in.'],
    [[['PASSWORD'], ['PASSWORD']], 'Two ways to log in are the same.']
  ])('says what is wrong with %j', (logins, sentence) => {
    expect(loginsProblem(logins)).toBe(sentence)
  })
})

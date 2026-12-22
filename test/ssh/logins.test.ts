import { describe, expect, it } from 'vitest'

import {
  addStep,
  addWay,
  canAddStep,
  canAddWay,
  CATALOGUE_METHOD,
  changeWay,
  describeLogin,
  type Logins,
  loginsProblem,
  methodLabel,
  METHODS,
  moveStepUp,
  newUserWays,
  newWay,
  removeStep,
  removeWay,
  type Steps,
  type WayDraft
} from '@/ssh/logins'

describe('the methods', () => {
  it('are the three of the service, in this order, each with the library name and label', () => {
    expect(METHODS).toStrictEqual(['PUBLICKEY', 'PASSWORD', 'KEYBOARD_INTERACTIVE', 'GSSAPI_WITH_MIC', 'HOSTBASED'])
    expect(CATALOGUE_METHOD).toStrictEqual({
      PUBLICKEY: 'publickey',
      PASSWORD: 'password',
      KEYBOARD_INTERACTIVE: 'keyboard-interactive',
      GSSAPI_WITH_MIC: 'gssapi-with-mic',
      HOSTBASED: 'hostbased'
    })
    expect(METHODS.map(methodLabel)).toStrictEqual([
      'Public key',
      'Password',
      'One-time code',
      'Kerberos (GSSAPI)',
      'Host-based'
    ])
  })

  it('describe a way in the order of its steps', () => {
    expect(describeLogin(['PUBLICKEY'])).toBe('Public key')
    expect(describeLogin(['KEYBOARD_INTERACTIVE', 'PASSWORD'])).toBe('One-time code, then password')
    expect(describeLogin(['PUBLICKEY', 'HOSTBASED'])).toBe('Public key, then host-based')
    expect(describeLogin(['PUBLICKEY', 'GSSAPI_WITH_MIC'])).toBe('Public key, then Kerberos (GSSAPI)')
  })
})

describe('what can be added', () => {
  it('lets a public key be asked again, and a password or a code once', () => {
    expect(canAddStep(['PUBLICKEY'], 'PUBLICKEY')).toBe(true)
    expect(canAddStep(['PUBLICKEY'], 'PASSWORD')).toBe(true)
    expect(canAddStep(['PASSWORD'], 'PASSWORD')).toBe(false)
    expect(canAddStep(['KEYBOARD_INTERACTIVE'], 'KEYBOARD_INTERACTIVE')).toBe(false)
    expect(canAddStep(['GSSAPI_WITH_MIC'], 'GSSAPI_WITH_MIC')).toBe(false)
    expect(canAddStep(['HOSTBASED'], 'HOSTBASED')).toBe(false)
    expect(canAddStep(['GSSAPI_WITH_MIC'], 'HOSTBASED')).toBe(true)
  })

  it('stops at four steps', () => {
    expect(canAddStep(['PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY'], 'PUBLICKEY')).toBe(true)
    expect(canAddStep(['PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY', 'PUBLICKEY'], 'PUBLICKEY')).toBe(false)
  })

  it('stops at eight ways', () => {
    const ways = (count: number) => Array.from({ length: count }, (_, index) => newWay(index + 1, ['PUBLICKEY']))

    expect(canAddWay(ways(7))).toBe(true)
    expect(canAddWay(ways(8))).toBe(false)
  })
})

const BLANK = {
  id: null,
  password: '',
  otp: '',
  notes: '',
  hasPassword: false,
  hasOtp: false,
  removingPassword: false,
  removingOtp: false
}

describe('a way as the form edits it', () => {
  it('is not saved, and holds nothing but its steps', () => {
    expect(newWay(4, ['PASSWORD'])).toStrictEqual({ ...BLANK, key: 4, steps: ['PASSWORD'] })
  })

  it('is one for a new user, a public key alone', () => {
    expect(newUserWays()).toStrictEqual([{ ...BLANK, key: 1, steps: ['PUBLICKEY'] }])
  })
})

describe('the edits of the ways', () => {
  const first: WayDraft = { ...newWay(1, ['PUBLICKEY']), id: 'way-1', password: 'typed' }
  const second: WayDraft = { ...newWay(2, ['PASSWORD']), notes: 'n' }
  const third: WayDraft = newWay(3, [])
  const ways = [first, second, third]

  it('add an empty way at the end, under a key past every key there is', () => {
    expect(addWay(ways)).toStrictEqual([...ways, { ...BLANK, key: 4, steps: [] }])
    // The highest key, wherever it stands: neither the last one nor the number of ways says it.
    expect(addWay([third, first]).map((way) => way.key)).toStrictEqual([3, 1, 4])
    expect(addWay([]).map((way) => way.key)).toStrictEqual([1])
  })

  it('remove the way of that key, and leave the others as they were', () => {
    expect(removeWay(ways, 1)).toStrictEqual([second, third])
    expect(removeWay(ways, 2)).toStrictEqual([first, third])
    expect(removeWay([third, first], 3)).toStrictEqual([first])
    expect(removeWay(ways, 9)).toStrictEqual(ways)
  })

  it('change the way of that key, and no other', () => {
    expect(changeWay(ways, 2, { otp: 'o', removingOtp: true })).toStrictEqual([
      first,
      { ...second, otp: 'o', removingOtp: true },
      third
    ])
    expect(changeWay([third, first], 1, { steps: ['PASSWORD'] })).toStrictEqual([third, { ...first, steps: ['PASSWORD'] }])
    expect(changeWay(ways, 9, { otp: 'o' })).toStrictEqual(ways)
  })

  it('leave what they were given as it was', () => {
    addWay(ways)
    removeWay(ways, 1)
    changeWay(ways, 1, { password: 'other' })

    expect(ways).toStrictEqual([
      { ...BLANK, key: 1, id: 'way-1', steps: ['PUBLICKEY'], password: 'typed' },
      { ...BLANK, key: 2, steps: ['PASSWORD'], notes: 'n' },
      { ...BLANK, key: 3, steps: [] }
    ])
  })
})

describe('the edits of the steps', () => {
  const steps: Steps = ['PASSWORD', 'KEYBOARD_INTERACTIVE', 'PUBLICKEY']

  it('add a step at the end, and remove one', () => {
    expect(addStep(['PUBLICKEY'], 'PASSWORD')).toStrictEqual(['PUBLICKEY', 'PASSWORD'])
    expect(removeStep(steps, 1)).toStrictEqual(['PASSWORD', 'PUBLICKEY'])
    expect(removeStep(steps, 0)).toStrictEqual(['KEYBOARD_INTERACTIVE', 'PUBLICKEY'])
  })

  it('move a step before the one before it', () => {
    expect(moveStepUp(steps, 1)).toStrictEqual(['KEYBOARD_INTERACTIVE', 'PASSWORD', 'PUBLICKEY'])
    expect(moveStepUp(steps, 2)).toStrictEqual(['PASSWORD', 'PUBLICKEY', 'KEYBOARD_INTERACTIVE'])
  })

  it('leave what they were given as it was', () => {
    addStep(steps, 'PUBLICKEY')
    removeStep(steps, 0)
    moveStepUp(steps, 1)

    expect(steps).toStrictEqual(['PASSWORD', 'KEYBOARD_INTERACTIVE', 'PUBLICKEY'])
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
    [[['PASSWORD', 'PASSWORD']], 'Only a public key can be asked for twice in one way to log in.'],
    [[['PASSWORD'], ['PASSWORD']], 'Two ways to log in are the same.']
  ])('says what is wrong with %j', (logins, sentence) => {
    expect(loginsProblem(logins)).toBe(sentence)
  })
})

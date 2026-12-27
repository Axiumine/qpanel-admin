import { describe, expect, it } from 'vitest'

import {
  EMPTY_SSH_KEY,
  EMPTY_SSH_USER,
  endpointToFormInput,
  sshKeyToFormInput,
  sshUserToFormInput,
  sshUserToWays
} from '@/ssh/form'
import type { SshEndpoint, SshKey, SshUser } from '@/ssh/outputs'

import { knockPort, sshEndpoint, sshKey, sshLogin, sshUser } from '../helpers/ssh'

describe('the form of an endpoint', () => {
  it('is blank on port 22 for a server with none', () => {
    expect(endpointToFormInput(null)).toStrictEqual({
      host: '',
      port: '22',
      knockSequence: [],
      knockCloseSequence: [],
      knockDelayMs: '',
      knockOpenSeconds: '',
      idJumpUser: ''
    })
  })

  it('holds what is saved, as text', () => {
    const saved = sshEndpoint({
      host: 'db.lan',
      port: 2222,
      knockSequence: [knockPort(7000, 'UDP')],
      knockCloseSequence: [knockPort(9000)],
      knockDelayMs: 0,
      knockOpenSeconds: 30,
      idJumpUser: 'usr-9'
    }) as SshEndpoint

    expect(endpointToFormInput(saved)).toStrictEqual({
      host: 'db.lan',
      port: '2222',
      knockSequence: [{ port: '7000', protocol: 'UDP' }],
      knockCloseSequence: [{ port: '9000', protocol: 'TCP' }],
      knockDelayMs: '0',
      knockOpenSeconds: '30',
      idJumpUser: 'usr-9'
    })
  })

  it('leaves blank what the service does not answer', () => {
    const saved = sshEndpoint({ knockDelayMs: undefined, idJumpUser: undefined }) as SshEndpoint

    expect(endpointToFormInput(saved)).toMatchObject({ knockDelayMs: '', knockOpenSeconds: '', idJumpUser: '' })
  })
})

describe('the form of a user', () => {
  const saved = sshUser(1, {
    logins: [
      sshLogin(7, { methods: ['PUBLICKEY', 'PASSWORD'], passwordSecretId: 'sec-1', notes: 'From the office.' }),
      sshLogin(3, { methods: ['KEYBOARD_INTERACTIVE'], otpSecretId: 'sec-2' }),
      sshLogin(5, { passwordSecretId: undefined, otpSecretId: undefined, notes: undefined })
    ]
  }) as SshUser
  const UNTYPED = { password: '', otp: '', removingPassword: false, removingOtp: false }

  it('starts empty', () => {
    expect(EMPTY_SSH_USER).toStrictEqual({ username: '', password: '', shell: '', notes: '' })
  })

  it('holds the name of a saved one', () => {
    expect(sshUserToFormInput(saved)).toStrictEqual({ username: 'user-1', password: '', shell: '', notes: '' })
    expect(sshUserToFormInput({ ...saved, shell: '/bin/sh', notes: 'n' })).toStrictEqual({
      username: 'user-1',
      password: '',
      shell: '/bin/sh',
      notes: 'n'
    })
  })

  it('holds the ways of a saved one in order, each under a key of its own, with its note and what it stores, never a secret', () => {
    expect(sshUserToWays(saved)).toStrictEqual([
      {
        ...UNTYPED,
        key: 1,
        id: 'way-7',
        steps: ['PUBLICKEY', 'PASSWORD'],
        notes: 'From the office.',
        hasPassword: true,
        hasOtp: false
      },
      { ...UNTYPED, key: 2, id: 'way-3', steps: ['KEYBOARD_INTERACTIVE'], notes: '', hasPassword: false, hasOtp: true },
      { ...UNTYPED, key: 3, id: 'way-5', steps: ['PUBLICKEY'], notes: '', hasPassword: false, hasOtp: false }
    ])
  })
})

describe('the form of a key', () => {
  it('starts as an empty key file', () => {
    expect(EMPTY_SSH_KEY).toStrictEqual({
      kind: 'KEY',
      label: '',
      publicKey: '',
      certificate: '',
      location: '',
      privateKey: '',
      passphrase: '',
      pin: ''
    })
  })

  it('holds the texts of a saved one, never a secret', () => {
    const saved = sshKey(1, {
      kind: 'CERTIFICATE',
      publicKey: 'p',
      certificate: 'c',
      location: 'l',
      privateKeySecretId: 'sec-1'
    }) as SshKey

    expect(sshKeyToFormInput(saved)).toStrictEqual({
      ...EMPTY_SSH_KEY,
      kind: 'CERTIFICATE',
      label: 'laptop-1',
      publicKey: 'p',
      certificate: 'c',
      location: 'l'
    })
    expect(sshKeyToFormInput(sshKey(2) as SshKey)).toStrictEqual({ ...EMPTY_SSH_KEY, label: 'laptop-2' })
  })
})

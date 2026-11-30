import { describe, expect, it } from 'vitest'

import { EMPTY_SSH_KEY, EMPTY_SSH_USER, endpointToFormInput, sshKeyToFormInput, sshUserToFormInput } from '@/ssh/form'
import type { SshEndpoint, SshKey, SshUser } from '@/ssh/outputs'

import { knockPort, sshEndpoint, sshKey, sshUser } from '../helpers/ssh'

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
  it('starts empty', () => {
    expect(EMPTY_SSH_USER).toStrictEqual({ username: '', password: '', otp: '', notes: '' })
  })

  it('holds the name and the notes of a saved one, never a secret', () => {
    const saved = sshUser(1, { notes: 'n', passwordSecretId: 'sec-1', otpSecretId: 'sec-2' }) as SshUser

    expect(sshUserToFormInput(saved)).toStrictEqual({ username: 'user-1', password: '', otp: '', notes: 'n' })
    expect(sshUserToFormInput(sshUser(2) as SshUser).notes).toBe('')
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

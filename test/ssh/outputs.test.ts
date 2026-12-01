import { buildSshOutputs } from '@thedoctorweb_agency/qpanel-common/connection/ssh'
import { describe, expect, it } from 'vitest'

import { describeHop, describeKnock } from '@/ssh/describe'
import { type SshEndpoint, sshOutputs, type SshUser } from '@/ssh/outputs'

import { knockPort, sshEndpoint, sshHop, sshKey, sshLogin, sshUser } from '../helpers/ssh'

const endpoint = (overrides: Record<string, unknown> = {}) => sshEndpoint(overrides) as SshEndpoint
const user = (overrides: Record<string, unknown> = {}) => sshUser(1, overrides) as SshUser

describe('sshOutputs', () => {
  it('hands the library the server, the user with the places of their keys, and the route', () => {
    const outputs = sshOutputs(
      'server-1',
      endpoint({
        port: 2222,
        knockSequence: [knockPort(7000), knockPort(8000, 'UDP')],
        knockCloseSequence: [knockPort(9000, 'UDP'), knockPort(9001)],
        knockDelayMs: 100,
        jumps: [
          sshHop({
            keyLocations: ['~/.ssh/bastion'],
            knockSequence: [knockPort(1, 'UDP')],
            knockCloseSequence: [knockPort(2)],
            knockDelayMs: 5
          })
        ]
      }),
      user({
        logins: [sshLogin(1, { methods: ['PUBLICKEY', 'KEYBOARD_INTERACTIVE'] }), sshLogin(2, { methods: ['PASSWORD'] })],
        keys: [sshKey(1, { location: '~/.ssh/first' }), sshKey(2), sshKey(3, { location: '~/.ssh/third' })]
      })
    )

    expect(outputs).toStrictEqual(
      buildSshOutputs({
        target: {
          name: 'server-1',
          host: 'web1.example.test',
          port: 2222,
          username: 'user-1',
          keyLocations: ['~/.ssh/first', '~/.ssh/third'],
          knockSequence: [
            { port: 7000, protocol: 'tcp' },
            { port: 8000, protocol: 'udp' }
          ],
          knockCloseSequence: [
            { port: 9000, protocol: 'udp' },
            { port: 9001, protocol: 'tcp' }
          ],
          knockDelayMs: 100
        },
        jumps: [
          {
            name: 'bastion',
            host: 'bastion.example.test',
            port: 2200,
            username: 'jump',
            keyLocations: ['~/.ssh/bastion'],
            knockSequence: [{ port: 1, protocol: 'udp' }],
            knockCloseSequence: [{ port: 2, protocol: 'tcp' }],
            knockDelayMs: 5
          }
        ],
        logins: [['publickey', 'keyboard-interactive'], ['password']]
      })
    )
  })

  it('leaves out a pause the service does not answer', () => {
    const outputs = sshOutputs(
      'server-1',
      endpoint({ knockSequence: [knockPort(7000)], knockDelayMs: undefined }),
      user({ keys: [sshKey(1, { location: '' })] })
    )

    expect(outputs?.find((output) => output.id === 'ssh.knock.0')?.text).toBe('knock web1.example.test 7000:tcp')
    expect(outputs?.find((output) => output.id === 'ssh.command.0')?.text).not.toContain('-i ')
  })

  it('leaves out the pause of a host passed through that has none', () => {
    const outputs = sshOutputs(
      'server-1',
      endpoint({ jumps: [sshHop({ knockSequence: [knockPort(1)], knockDelayMs: undefined })] }),
      user()
    )

    expect(outputs?.find((output) => output.id === 'ssh.knock.0')?.text).toBe('knock bastion.example.test 1:tcp')
  })

  it('is null when the library can write nothing', () => {
    expect(sshOutputs('two\nlines', endpoint(), user())).toBeNull()
  })
})

describe('the words of a route', () => {
  it('write a knock in the order of its ports', () => {
    expect(describeKnock([knockPort(7000), knockPort(8000, 'UDP')] as SshEndpoint['knockSequence'])).toBe('7000/tcp → 8000/udp')
  })

  it('write a hop as user, host and port, an IPv6 address in brackets', () => {
    expect(describeHop(sshHop() as SshEndpoint['jumps'][number])).toBe('jump@bastion.example.test:2200')
    expect(describeHop(sshHop({ host: '2001:db8::7' }) as SshEndpoint['jumps'][number])).toBe('jump@[2001:db8::7]:2200')
  })
})

import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import { REVEAL_RATE_LIMITED } from '@/accounts/messages'
import { SERVER_GONE } from '@/servers/messages'
import * as messages from '@/ssh/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })

describe('the SSH sentences', () => {
  it('are fixed text', () => {
    expect(Object.fromEntries(Object.entries(messages).filter(([, value]) => typeof value === 'string'))).toStrictEqual({
      SERVER_LOAD_UNAVAILABLE: 'Could not load the server. Try again in a moment.',
      ENDPOINT_REFUSED: 'The SSH address was refused: check the fields and the host to pass through.',
      ENDPOINT_SAVE_UNAVAILABLE: 'Could not save the SSH address. Try again in a moment.',
      ENDPOINT_GONE: 'This server has no SSH address any more.',
      ENDPOINT_IN_USE: 'Another server is reached through this one. Change that route first.',
      ENDPOINT_DELETE_UNAVAILABLE: 'Could not delete the SSH address. Try again in a moment.',
      JUMP_USERS_UNAVAILABLE: 'Could not load the users to pass through. Try again in a moment.',
      SSH_USER_REFUSED: 'The user was refused: check the fields.',
      SSH_USER_NAME_TAKEN: 'This server already has a user of that name.',
      SSH_USER_GONE: 'This user no longer exists.',
      SSH_USER_SAVE_UNAVAILABLE: 'Could not save the user. Try again in a moment.',
      SSH_USER_IN_USE: 'Another server is reached through this user. Change that route first.',
      SSH_USER_DELETE_UNAVAILABLE: 'Could not delete the user. Try again in a moment.',
      SSH_KEY_REFUSED: 'The key was refused: check the fields.',
      SSH_KEY_LABEL_TAKEN: 'This user already has a key with that label.',
      SSH_KEY_GONE: 'This key no longer exists.',
      SSH_KEY_SAVE_UNAVAILABLE: 'Could not save the key. Try again in a moment.',
      SSH_KEY_DELETE_UNAVAILABLE: 'Could not delete the key. Try again in a moment.',
      SSH_SECRET_GONE: 'This secret is no longer stored.',
      SSH_REVEAL_UNAVAILABLE: 'Could not reveal the secret. Try again in a moment.',
      SSH_COMMANDS_UNWRITABLE: 'No command can be written for this user. Check the server name and the key locations.',
      SSH_COMMANDS_NEED_ADDRESS: 'Add the SSH address of this server to get the commands.'
    })
  })

  it.each([
    ['endpointSaveFailure', 'BAD_USER_INPUT', messages.ENDPOINT_REFUSED],
    ['endpointSaveFailure', 'NOT_FOUND', SERVER_GONE],
    ['endpointSaveFailure', 'INTERNAL', messages.ENDPOINT_SAVE_UNAVAILABLE],
    ['endpointDeleteFailure', 'CONFLICT', messages.ENDPOINT_IN_USE],
    ['endpointDeleteFailure', 'NOT_FOUND', messages.ENDPOINT_GONE],
    ['endpointDeleteFailure', 'INTERNAL', messages.ENDPOINT_DELETE_UNAVAILABLE],
    ['sshUserCreateFailure', 'BAD_USER_INPUT', messages.SSH_USER_REFUSED],
    ['sshUserCreateFailure', 'CONFLICT', messages.SSH_USER_NAME_TAKEN],
    ['sshUserCreateFailure', 'NOT_FOUND', SERVER_GONE],
    ['sshUserCreateFailure', 'INTERNAL', messages.SSH_USER_SAVE_UNAVAILABLE],
    ['sshUserUpdateFailure', 'BAD_USER_INPUT', messages.SSH_USER_REFUSED],
    ['sshUserUpdateFailure', 'CONFLICT', messages.SSH_USER_NAME_TAKEN],
    ['sshUserUpdateFailure', 'NOT_FOUND', messages.SSH_USER_GONE],
    ['sshUserUpdateFailure', 'INTERNAL', messages.SSH_USER_SAVE_UNAVAILABLE],
    ['sshUserDeleteFailure', 'CONFLICT', messages.SSH_USER_IN_USE],
    ['sshUserDeleteFailure', 'NOT_FOUND', messages.SSH_USER_GONE],
    ['sshUserDeleteFailure', 'INTERNAL', messages.SSH_USER_DELETE_UNAVAILABLE],
    ['sshKeyCreateFailure', 'BAD_USER_INPUT', messages.SSH_KEY_REFUSED],
    ['sshKeyCreateFailure', 'CONFLICT', messages.SSH_KEY_LABEL_TAKEN],
    ['sshKeyCreateFailure', 'NOT_FOUND', messages.SSH_USER_GONE],
    ['sshKeyCreateFailure', 'INTERNAL', messages.SSH_KEY_SAVE_UNAVAILABLE],
    ['sshKeyUpdateFailure', 'BAD_USER_INPUT', messages.SSH_KEY_REFUSED],
    ['sshKeyUpdateFailure', 'CONFLICT', messages.SSH_KEY_LABEL_TAKEN],
    ['sshKeyUpdateFailure', 'NOT_FOUND', messages.SSH_KEY_GONE],
    ['sshKeyUpdateFailure', 'INTERNAL', messages.SSH_KEY_SAVE_UNAVAILABLE],
    ['sshKeyDeleteFailure', 'NOT_FOUND', messages.SSH_KEY_GONE],
    ['sshKeyDeleteFailure', 'INTERNAL', messages.SSH_KEY_DELETE_UNAVAILABLE],
    ['sshRevealFailure', 'RATE_LIMITED', REVEAL_RATE_LIMITED],
    ['sshRevealFailure', 'NOT_FOUND', messages.SSH_SECRET_GONE],
    ['sshRevealFailure', 'INTERNAL', messages.SSH_REVEAL_UNAVAILABLE]
  ] as const)('%s answers %s with its own sentence', (name, code, sentence) => {
    expect(messages[name](coded(code))).toBe(sentence)
  })
})

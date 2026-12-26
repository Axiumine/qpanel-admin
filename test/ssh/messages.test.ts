import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import { REVEAL_RATE_LIMITED } from '@/accounts/messages'
import { SERVER_GONE } from '@/servers/messages'
import * as messages from '@/ssh/messages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })

describe('the SSH sentences', () => {
  it('says of a sent knock that the packets left, and not that the port answered', () => {
    expect(messages.knockSent('OPEN', 'web-1')).toBe(
      'The opening knock packets were sent to web-1. This does not show that the port is open.'
    )
    expect(messages.knockSent('CLOSE', 'web-1')).toBe(
      'The closing knock packets were sent to web-1. This does not show that the port is closed.'
    )
  })

  it('are fixed text', () => {
    expect(Object.fromEntries(Object.entries(messages).filter(([, value]) => typeof value === 'string'))).toStrictEqual({
      SERVER_LOAD_UNAVAILABLE: 'Could not load the server. Try again in a moment.',
      ENDPOINT_REFUSED: 'The SSH address was not saved: check the fields and the host to pass through, and save again.',
      ENDPOINT_SAVE_UNAVAILABLE: 'Could not save the SSH address. Try again in a moment.',
      ENDPOINT_GONE: 'This server has no SSH address any more. Reload the page.',
      ENDPOINT_IN_USE: 'Another server is reached through this one. Change that route first.',
      ENDPOINT_DELETE_UNAVAILABLE: 'Could not delete the SSH address. Try again in a moment.',
      JUMP_USERS_UNAVAILABLE: 'Could not load the users to pass through. Try again in a moment.',
      KNOCK_REFUSED:
        'The knock was refused. qPanel sends it only to a server reached directly, and only a sequence it can send in 25 seconds: its pauses, and half a second for each TCP port.',
      KNOCK_RATE_LIMITED: 'Too many knocks in a short time. Wait a while and try again.',
      KNOCK_UNAVAILABLE: 'Could not send the knock. Try again in a moment.',
      SSH_USER_REFUSED: 'The user was not saved: a value was refused. Check the fields and save again.',
      SSH_USER_NAME_TAKEN: 'This server already has a user of that name. Choose another name.',
      SSH_USER_GONE: 'This user no longer exists. Reload the page.',
      SSH_USER_SAVE_UNAVAILABLE: 'Could not save the user. Try again in a moment.',
      SSH_USER_IN_USE: 'Another server is reached through this user. Change that route first.',
      SSH_USER_DELETE_UNAVAILABLE: 'Could not delete the user. Try again in a moment.',
      SSH_KEY_REFUSED: 'The key was not saved: a value was refused. Check the fields and save again.',
      SSH_KEY_LABEL_TAKEN: 'This user already has a key with that label. Choose another label.',
      SSH_KEY_GONE: 'This key no longer exists. Reload the page.',
      SSH_KEY_SAVE_UNAVAILABLE: 'Could not save the key. Try again in a moment.',
      SSH_KEY_DELETE_UNAVAILABLE: 'Could not delete the key. Try again in a moment.',
      SSH_ADDRESSES_REFUSED: 'The addresses were not saved: a value was refused. Check the fields and save again.',
      SSH_ADDRESSES_LABEL_TAKEN: 'Two addresses have the same label. Give each its own.',
      SSH_ADDRESSES_SAVE_UNAVAILABLE: 'Could not save the addresses. Try again in a moment.',
      SSH_HOST_KEY_REFUSED: 'The host key was not added: check the line and try again.',
      SSH_HOST_KEY_TAKEN: 'This server already has that host key. Paste another one, or close the form.',
      SSH_HOST_KEY_GONE: 'This host key is no longer recorded. Reload the page.',
      SSH_HOST_KEY_SAVE_UNAVAILABLE: 'Could not add the host key. Try again in a moment.',
      SSH_HOST_KEY_DELETE_UNAVAILABLE: 'Could not delete the host key. Try again in a moment.',
      SSH_IDENTITIES_LOAD_UNAVAILABLE: 'Could not load the SSH identities. Try again in a moment.',
      SSH_IDENTITY_REFUSED: 'The identity was not saved: a value was refused. Check the fields and save again.',
      SSH_IDENTITY_LABEL_TAKEN: 'There is already an identity with that label. Choose another label.',
      SSH_IDENTITY_GONE: 'This identity no longer exists. Reload the page.',
      SSH_IDENTITY_SAVE_UNAVAILABLE: 'Could not save the identity. Try again in a moment.',
      SSH_IDENTITY_IN_USE: 'SSH users are linked to this identity. Unlink it from them first.',
      SSH_IDENTITY_DELETE_UNAVAILABLE: 'Could not delete the identity. Try again in a moment.',
      SSH_LINK_GONE: 'This user or this identity no longer exists. Reload the page.',
      SSH_LINK_REFUSED:
        'The list was refused: one of the identities was deleted, or the user would have more than 16. Reload the page and try again.',
      SSH_LINK_UNAVAILABLE: 'Could not change the shared identities. Try again in a moment.',
      SSH_KNOWN_HOSTS_UNAVAILABLE: 'No known_hosts line can be written for these keys. Check the addresses of the server.',
      SSH_SECRET_GONE: 'This secret is no longer stored. Reload the page.',
      SSH_REVEAL_UNAVAILABLE: 'Could not reveal the secret. Try again in a moment.',
      SSH_COMMANDS_UNWRITABLE: 'No command can be written for this user. Check the server name and the key locations.',
      SSH_COMMANDS_NEED_ADDRESS: 'Add the SSH address of this server to get the commands.'
    })
  })

  it.each([
    ['endpointSaveFailure', 'BAD_USER_INPUT', messages.ENDPOINT_REFUSED],
    ['endpointSaveFailure', 'NOT_FOUND', SERVER_GONE],
    ['endpointSaveFailure', 'INTERNAL', messages.ENDPOINT_SAVE_UNAVAILABLE],
    ['knockFailure', 'BAD_USER_INPUT', messages.KNOCK_REFUSED],
    ['knockFailure', 'NOT_FOUND', messages.ENDPOINT_GONE],
    ['knockFailure', 'RATE_LIMITED', messages.KNOCK_RATE_LIMITED],
    ['knockFailure', 'INTERNAL', messages.KNOCK_UNAVAILABLE],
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
    ['addressesSaveFailure', 'BAD_USER_INPUT', messages.SSH_ADDRESSES_REFUSED],
    ['addressesSaveFailure', 'CONFLICT', messages.SSH_ADDRESSES_LABEL_TAKEN],
    ['addressesSaveFailure', 'NOT_FOUND', SERVER_GONE],
    ['addressesSaveFailure', 'INTERNAL', messages.SSH_ADDRESSES_SAVE_UNAVAILABLE],
    ['hostKeyAddFailure', 'BAD_USER_INPUT', messages.SSH_HOST_KEY_REFUSED],
    ['hostKeyAddFailure', 'CONFLICT', messages.SSH_HOST_KEY_TAKEN],
    ['hostKeyAddFailure', 'NOT_FOUND', SERVER_GONE],
    ['hostKeyAddFailure', 'INTERNAL', messages.SSH_HOST_KEY_SAVE_UNAVAILABLE],
    ['hostKeyDeleteFailure', 'NOT_FOUND', messages.SSH_HOST_KEY_GONE],
    ['hostKeyDeleteFailure', 'INTERNAL', messages.SSH_HOST_KEY_DELETE_UNAVAILABLE],
    ['sshIdentitySaveFailure', 'BAD_USER_INPUT', messages.SSH_IDENTITY_REFUSED],
    ['sshIdentitySaveFailure', 'CONFLICT', messages.SSH_IDENTITY_LABEL_TAKEN],
    ['sshIdentitySaveFailure', 'NOT_FOUND', messages.SSH_IDENTITY_GONE],
    ['sshIdentitySaveFailure', 'INTERNAL', messages.SSH_IDENTITY_SAVE_UNAVAILABLE],
    ['sshIdentityDeleteFailure', 'CONFLICT', messages.SSH_IDENTITY_IN_USE],
    ['sshIdentityDeleteFailure', 'NOT_FOUND', messages.SSH_IDENTITY_GONE],
    ['sshIdentityDeleteFailure', 'INTERNAL', messages.SSH_IDENTITY_DELETE_UNAVAILABLE],
    ['sshLinkFailure', 'BAD_USER_INPUT', messages.SSH_LINK_REFUSED],
    ['sshLinkFailure', 'NOT_FOUND', messages.SSH_LINK_GONE],
    ['sshLinkFailure', 'INTERNAL', messages.SSH_LINK_UNAVAILABLE],
    ['sshRevealFailure', 'RATE_LIMITED', REVEAL_RATE_LIMITED],
    ['sshRevealFailure', 'NOT_FOUND', messages.SSH_SECRET_GONE],
    ['sshRevealFailure', 'INTERNAL', messages.SSH_REVEAL_UNAVAILABLE]
  ] as const)('%s answers %s with its own sentence', (name, code, sentence) => {
    expect(messages[name](coded(code))).toBe(sentence)
  })
})

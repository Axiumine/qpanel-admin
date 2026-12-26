import { CombinedError } from '@urql/core'
import { GraphQLError } from 'graphql'
import { describe, expect, it } from 'vitest'

import * as messages from '@/domains/credentialMessages'

const coded = (code: string) =>
  new CombinedError({ graphQLErrors: [new GraphQLError('a message of the service', { extensions: { code } })] })

describe('the sentences of a credential', () => {
  it('are fixed text', () => {
    expect(Object.fromEntries(Object.entries(messages).filter(([, value]) => typeof value === 'string'))).toStrictEqual({
      CREDENTIAL_REFUSED: 'The credential was not saved: a value was refused. Check the fields and save again.',
      CREDENTIAL_LABEL_TAKEN: 'This service already has a credential with that label. Choose another label.',
      CREDENTIAL_GONE: 'This credential no longer exists. Reload the page.',
      CREDENTIAL_SERVICE_GONE: 'This service no longer exists. Reload the page.',
      CREDENTIAL_SAVE_UNAVAILABLE: 'Could not save the credential. Try again in a moment.',
      CREDENTIAL_DELETE_UNAVAILABLE: 'Could not delete the credential. Try again in a moment.'
    })
  })

  it.each([
    ['credentialCreateFailure', 'BAD_USER_INPUT', messages.CREDENTIAL_REFUSED],
    ['credentialCreateFailure', 'CONFLICT', messages.CREDENTIAL_LABEL_TAKEN],
    ['credentialCreateFailure', 'NOT_FOUND', messages.CREDENTIAL_SERVICE_GONE],
    ['credentialCreateFailure', 'INTERNAL', messages.CREDENTIAL_SAVE_UNAVAILABLE],
    ['credentialUpdateFailure', 'BAD_USER_INPUT', messages.CREDENTIAL_REFUSED],
    ['credentialUpdateFailure', 'CONFLICT', messages.CREDENTIAL_LABEL_TAKEN],
    ['credentialUpdateFailure', 'NOT_FOUND', messages.CREDENTIAL_GONE],
    ['credentialUpdateFailure', 'INTERNAL', messages.CREDENTIAL_SAVE_UNAVAILABLE],
    ['credentialDeleteFailure', 'NOT_FOUND', messages.CREDENTIAL_GONE],
    ['credentialDeleteFailure', 'INTERNAL', messages.CREDENTIAL_DELETE_UNAVAILABLE]
  ] as const)('%s answers %s with its own sentence', (name, code, sentence) => {
    expect(messages[name](coded(code))).toBe(sentence)
  })
})

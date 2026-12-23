import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Provider } from 'urql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createGraphQLClient } from '@/api/client'
import { setAccessToken } from '@/api/tokenStore'
import { type OptionsQuery, useClientOptions, useRegistrarOptions, useSshIdentityOptions } from '@/domains/options'

import { codedError, type GraphQLReply, stubGraphQL } from '../helpers/graphql'

const PICKERS: [string, string, (paused: boolean) => OptionsQuery, unknown][] = [
  ['registrars', 'RegistrarOptions', (paused) => useRegistrarOptions('', paused), { id: 'a', name: 'Alpha' }],
  ['clients', 'ClientOptions', (paused) => useClientOptions(false, '', paused), { id: 'a', legalName: 'Alpha' }],
  ['sshIdentities', 'SshIdentityOptions', (paused) => useSshIdentityOptions([], '', paused), { id: 'a', label: 'Alpha' }]
]

const render = (operation: string, reply: GraphQLReply, use: (paused: boolean) => OptionsQuery, paused: boolean) => {
  const stub = stubGraphQL({ [operation]: reply })
  const client = createGraphQLClient({ onSessionLost: () => undefined })
  const wrapper = ({ children }: { children: ReactNode }) => <Provider value={client}>{children}</Provider>

  return { stub, ...renderHook(() => use(paused), { wrapper }) }
}

describe.each(PICKERS)('the options of %s', (field, operation, use, item) => {
  beforeEach(() => {
    setAccessToken('tok-1')
  })

  it('are neither there nor failed while the picker is closed, and nothing is asked', () => {
    const { result, stub } = render(operation, { data: null }, use, true)

    expect(result.current).toEqual({ page: undefined, failed: false })
    expect(stub.calls).toHaveLength(0)
  })

  it('are there, and not failed, once the service answered', async () => {
    const { result } = render(operation, { data: { [field]: { items: [item], total: 1 } } }, use, false)

    await waitFor(() => {
      expect(result.current).toEqual({ page: { options: [{ id: 'a', label: 'Alpha' }], total: 1 }, failed: false })
    })
  })

  it('say that they failed when an answer has an error next to its data', async () => {
    const { result } = render(
      operation,
      { data: { [field]: { items: [item], total: 1 } }, errors: [codedError('INTERNAL', 'a message of the service')] },
      use,
      false
    )

    await waitFor(() => {
      expect(result.current.failed).toBe(true)
    })
  })
})

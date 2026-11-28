import { act, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { clearSession, getSession, setSession } from '@/auth/session'

import type { GraphQLCall } from '../helpers/graphql'
import { codedError, meOk, refusedBy, stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'

/** What a restore leaves: signed in, and no idea who as. */
const UNKNOWN = { session: { email: null } } as const

const meCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'Me')

/** A request held open by the test, so that it can act while the answer is on its way. */
const hold = () => {
  let release: () => void = () => undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })

  return {
    gate,
    release: () =>
      act(async () => {
        release()
        await gate
      })
  }
}

/** Lets the pending promises and timers of the test run to the end: a refusal to act leaves nothing to wait for. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)))

describe('useIdentity', () => {
  it('asks the resource service who is signed in, with the access token, and fills the session', async () => {
    const stub = stubGraphQL({ Me: meOk('admin@example.test') })
    await renderRoute('/settings', UNKNOWN)

    await waitFor(() => {
      expect(getSession()).toEqual({ email: 'admin@example.test' })
    })

    expect(stub.calls).toEqual([
      {
        operationName: 'Me',
        variables: {},
        url: ENDPOINT.adminResource,
        method: 'POST',
        authorization: 'Bearer access:tok-1',
        credentials: 'include'
      }
    ])
    expect(screen.getByRole('banner')).toHaveTextContent('admin@example.test')
  })

  it('asks nothing when the session already knows who it is', async () => {
    const stub = stubGraphQL({})
    await renderRoute('/settings')
    await settle()

    expect(stub.calls).toEqual([])
    expect(getSession()).toEqual({ email: 'admin@example.test' })
  })

  it('asks nothing when there is no session to ask about', async () => {
    const stub = stubGraphQL({ Me: meOk('admin@example.test') })
    await renderRoute('/settings', { session: null }, () => Promise.resolve(true))
    await settle()

    expect(stub.calls).toEqual([])
    expect(getSession()).toBeNull()
  })

  it('shows no identity, and no placeholder, while the answer is on its way', async () => {
    stubGraphQL({ Me: { pending: true } })
    await renderRoute('/', UNKNOWN)
    await settle()

    expect(getSession()).toEqual({ email: null })
    expect(screen.getByRole('banner')).not.toHaveTextContent('@')
    expect(screen.getByRole('banner')).not.toHaveTextContent('null')
    expect(screen.getByRole('banner')).not.toHaveTextContent('undefined')
  })

  it.each([
    ['a server error', refusedBy(500, 'Internal Server Error')],
    ['a service that cannot be reached', { networkError: 'offline' }],
    ['an error of the resource service', { errors: [codedError('INTERNAL_SERVER_ERROR', 'Internal server error')] }]
  ])('leaves the identity unknown, and asks no more, after %s', async (_label, reply) => {
    const stub = stubGraphQL({ Me: reply, GlobalStats: { pending: true } })
    const { router } = await renderRoute('/', UNKNOWN)
    await waitFor(() => {
      expect(meCalls(stub.calls)).toHaveLength(1)
    })
    await settle()

    await router.navigate({ to: '/settings' })
    await router.navigate({ to: '/' })
    await settle()

    expect(getSession()).toEqual({ email: null })
    expect(screen.getByRole('banner')).not.toHaveTextContent('@')
    expect(meCalls(stub.calls)).toHaveLength(1)
  })

  it('asks once for the whole visit, however many pages the admin opens', async () => {
    const stub = stubGraphQL({ Me: meOk('admin@example.test'), GlobalStats: { pending: true } })
    const { router } = await renderRoute('/', UNKNOWN)
    await waitFor(() => {
      expect(getSession()).toEqual({ email: 'admin@example.test' })
    })

    await router.navigate({ to: '/settings' })
    await router.navigate({ to: '/' })
    await settle()

    expect(meCalls(stub.calls)).toHaveLength(1)
  })

  // The page stays up between a sign-out and the unload, and the answer can land in that gap.
  it('does not write an identity into a session that was cleared while it waited', async () => {
    const { gate, release } = hold()
    const stub = stubGraphQL({ Me: { ...meOk('admin@example.test'), gate } })
    await renderRoute('/', UNKNOWN)
    await waitFor(() => {
      expect(meCalls(stub.calls)).toHaveLength(1)
    })

    act(() => {
      clearSession()
    })
    await release()
    await settle()

    expect(getSession()).toBeNull()
  })

  it('does not overwrite an identity that signed in while it waited', async () => {
    const { gate, release } = hold()
    const stub = stubGraphQL({ Me: { ...meOk('old@example.test'), gate } })
    await renderRoute('/', UNKNOWN)
    await waitFor(() => {
      expect(meCalls(stub.calls)).toHaveLength(1)
    })

    act(() => {
      setSession({ email: 'new@example.test' })
    })
    await release()
    await settle()

    expect(getSession()).toEqual({ email: 'new@example.test' })
  })
})

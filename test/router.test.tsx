import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'

import { graphQLError, meOk, refusedBy, setupStatus, stubGraphQL } from './helpers/graphql'
import { expectOn } from './helpers/icons'
import { renderRoute } from './helpers/render'

const SIGNED_OUT = { token: null, session: null } as const

const minted = (accessToken: string) => ({ data: { refresh: { status: true, accessToken } } })

const raceLost = {
  errors: [graphQLError('Conflict', 'Refresh in progress, retry.', 409, 'REFRESH_RACE_RETRY')],
  status: 409
}

const refreshCalls = (calls: readonly { operationName: string }[]) => calls.filter((call) => call.operationName === 'Refresh')

describe('route guard', () => {
  it('lets a signed-in admin through, without asking the service anything', async () => {
    const stub = stubGraphQL({})
    const { router } = await renderRoute('/settings')

    expect(router.state.location.pathname).toBe('/settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(stub.calls).toEqual([])
  })

  describe('on a page load that holds no session', () => {
    it('restores the session from the refresh cookie before it decides, and shows the page', async () => {
      const stub = stubGraphQL({ Refresh: minted('tok-9'), Me: meOk('admin@example.test') })
      const { router } = await renderRoute('/settings', SIGNED_OUT)

      expect(router.state.location.pathname).toBe('/settings')
      expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
      expect(getAccessToken()).toBe('tok-9')
      // The refresh answers a token and no email: `me` is what says who it is, once the page is up.
      await waitFor(() => {
        expect(getSession()).toEqual({ email: 'admin@example.test' })
      })
      expect(stub.calls).toEqual([
        {
          operationName: 'Refresh',
          variables: {},
          url: ENDPOINT.adminAuthorization,
          method: 'POST',
          authorization: null,
          credentials: 'include'
        },
        {
          operationName: 'Me',
          variables: {},
          url: ENDPOINT.adminResource,
          method: 'POST',
          authorization: 'Bearer access:tok-9',
          credentials: 'include'
        }
      ])
    })

    it('shows the shell, and who is signed in once `me` has answered', async () => {
      stubGraphQL({ Refresh: minted('tok-9'), Me: meOk('admin@example.test') })
      await renderRoute('/', SIGNED_OUT)

      await waitFor(() => {
        expect(screen.getByRole('banner')).toHaveTextContent('admin@example.test')
      })
      expectOn(screen.getByRole('button', { name: 'Log out of this session' }))
    })

    it('sends one refresh, however many times the guard is evaluated', async () => {
      const stub = stubGraphQL({ Refresh: minted('tok-9') })
      const { router } = await renderRoute('/', SIGNED_OUT)

      await router.navigate({ to: '/' })
      await router.invalidate()

      expect(refreshCalls(stub.calls)).toHaveLength(1)
    })

    it('survives a refresh race lost to another tab', async () => {
      const stub = stubGraphQL({ Refresh: [raceLost, minted('tok-9')] })
      await renderRoute('/', SIGNED_OUT)

      expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
      expect(refreshCalls(stub.calls)).toHaveLength(2)
    })

    it('sends the visitor to the login page, remembering where they were going, when there is no cookie', async () => {
      stubGraphQL({ Refresh: refusedBy(401, 'Unauthorized'), SetupStatus: setupStatus(true) })
      const { router, onSessionLost } = await renderRoute('/', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(router.state.location.pathname).toBe('/login')
      expect(router.state.location.search).toEqual({ redirect: '/' })
      expect(getSession()).toBeNull()
      expect(getAccessToken()).toBeNull()
      // ⚠️ The refusal is an answer, not a lost session: reloading the page here would throw the `?redirect=` away.
      expect(onSessionLost).not.toHaveBeenCalled()
    })

    it('keeps the whole address in the redirect, query and hash included', async () => {
      stubGraphQL({ Refresh: refusedBy(401, 'Unauthorized'), SetupStatus: setupStatus(true) })
      // `/` is the one page behind the guard today, so the hash and query ride on it.
      const { router } = await renderRoute('/?tab=domains#top', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(router.state.location.search).toEqual({ redirect: '/?tab=domains#top' })
    })

    it.each([
      ['a rate limit', refusedBy(429, 'Too Many Requests')],
      ['a server error', refusedBy(500, 'Internal Server Error')],
      ['an unreachable service', { networkError: 'offline' }]
    ])('sends the visitor to the login page on %s, and does not reload the page', async (_label, reply) => {
      stubGraphQL({ Refresh: reply, SetupStatus: setupStatus(true) })
      const { router, onSessionLost } = await renderRoute('/', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(router.state.location.pathname).toBe('/login')
      expect(onSessionLost).not.toHaveBeenCalled()
    })

    it('asks once for the whole visit: the login page that follows asks only the public service', async () => {
      const stub = stubGraphQL({ Refresh: refusedBy(401, 'Unauthorized'), SetupStatus: setupStatus(true) })
      await renderRoute('/', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(stub.calls.map((call) => call.operationName)).toEqual(['Refresh', 'SetupStatus'])
    })
  })

  it('guards the settings page like the dashboard, and remembers it', async () => {
    stubGraphQL({ Refresh: refusedBy(401, 'Unauthorized'), SetupStatus: setupStatus(true) })
    const { router } = await renderRoute('/settings', SIGNED_OUT)
    await screen.findByLabelText('Email')

    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toEqual({ redirect: '/settings' })
  })

  // The setup and login pages sit outside the guarded frame: they are reachable with no session, ask no refresh, and
  // carry no sidebar.
  it.each([
    ['/login', 'Log in', setupStatus(true)],
    ['/setup', 'First-run setup', setupStatus(false)]
  ])('does not guard %s', async (path, heading, status) => {
    const stub = stubGraphQL({ SetupStatus: status })
    const { router } = await renderRoute(path, SIGNED_OUT)

    await screen.findByLabelText('Email')

    expect(router.state.location.pathname).toBe(path)
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument()
    expect(refreshCalls(stub.calls)).toEqual([])
  })

  it('takes the restorer it is given, and asks it once per guarded visit', async () => {
    stubGraphQL({})
    const restoreSession = vi.fn(() => Promise.resolve(true))

    await renderRoute('/', SIGNED_OUT, restoreSession)

    expect(restoreSession).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })
})

describe('the login search params', () => {
  const searchOf = async (url: string) => {
    stubGraphQL({ SetupStatus: setupStatus(true) })
    const { router } = await renderRoute(url, SIGNED_OUT)
    await screen.findByLabelText('Email')
    return router.state.location.search
  }

  it('keeps the address the admin was going to', async () => {
    expect(await searchOf('/login?redirect=%2Fclients')).toEqual({ redirect: '/clients' })
  })

  it('says nothing when the URL says nothing', async () => {
    expect(await searchOf('/login')).toEqual({})
  })

  // A hand-edited URL lands on the login page, not on a validation crash.
  it('drops a redirect that is not text', async () => {
    expect(await searchOf('/login?redirect=1')).toEqual({})
  })

  it('keeps the word of a sign-out the server did not confirm', async () => {
    expect(await searchOf('/login?signout=unconfirmed')).toEqual({ signout: 'unconfirmed' })
  })

  it.each([['?signout=confirmed'], ['?signout=1'], ['?signout=']])('drops %s', async (search) => {
    expect(await searchOf(`/login${search}`)).toEqual({})
  })
})

describe('the not-found page', () => {
  it('is what an unknown address renders, signed in or not, and asks no service', async () => {
    const stub = stubGraphQL({})
    await renderRoute('/nowhere', SIGNED_OUT)

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(stub.calls).toEqual([])
  })
})

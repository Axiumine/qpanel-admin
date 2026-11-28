import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'

import { press } from '../helpers/forms'
import { graphQLError, refusedBy, stubGraphQL } from '../helpers/graphql'
import { stubLocationAssign } from '../helpers/location'
import { renderRoute } from '../helpers/render'

const expired = { errors: [graphQLError('Invalid token', undefined, 498)], status: 498 }

const minted = (accessToken: string) => ({ data: { refresh: { status: true, accessToken } } })

const callsOf = (calls: readonly { operationName: string }[], ...names: string[]) =>
  calls.filter((call) => names.includes(call.operationName))

describe('signing out from the header', () => {
  describe('"Log out"', () => {
    it('ends this session on the logout service, then leaves for the login page', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ Logout: { data: { logout: true } } })
      await renderRoute('/')

      press('Log out')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledTimes(1)
      })

      expect(assign).toHaveBeenCalledWith('/login')
      expect(stub.calls).toEqual([
        {
          operationName: 'Logout',
          variables: {},
          url: ENDPOINT.logout,
          method: 'POST',
          authorization: 'Bearer access:tok-1',
          credentials: 'include'
        }
      ])
      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    it('leaves after the answer, not before it', async () => {
      const assign = stubLocationAssign()
      stubGraphQL({ Logout: { pending: true } })
      await renderRoute('/')

      press('Log out')
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
      })

      expect(assign).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-1')
    })

    it.each([
      ['a server error', refusedBy(500, 'Internal Server Error')],
      ['a service that cannot be reached', { networkError: 'offline' }],
      ['a refusal of the token', refusedBy(401, 'Unauthorized')]
    ])('leaves all the same after %s', async (_label, reply) => {
      const assign = stubLocationAssign()
      stubGraphQL({ Logout: reply })
      await renderRoute('/')

      press('Log out')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login')
      })

      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    it('refreshes first when the page was reloaded and holds no access token', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ Refresh: minted('tok-2'), Logout: { data: { logout: true } } })
      await renderRoute('/', { token: null })

      press('Log out')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login')
      })

      expect(stub.calls.map((call) => [call.operationName, call.authorization])).toEqual([
        ['Refresh', null],
        ['Logout', 'Bearer access:tok-2']
      ])
    })

    it('leaves even when the refresh behind it is refused', async () => {
      const assign = stubLocationAssign()
      stubGraphQL({ Refresh: refusedBy(401, 'Unauthorized'), Logout: refusedBy(499, 'Token required') })
      const { onSessionLost } = await renderRoute('/', { token: null })

      press('Log out')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login')
      })

      expect(onSessionLost).toHaveBeenCalled()
      expect(getAccessToken()).toBeNull()
    })

    it('sends one request however often the button is pressed', async () => {
      stubLocationAssign()
      const stub = stubGraphQL({ Logout: { pending: true } })
      await renderRoute('/')

      press('Log out')
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
      })
      fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
      fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))

      expect(callsOf(stub.calls, 'Logout', 'LogoutAll')).toHaveLength(1)
    })

    it('turns both buttons off while it runs', async () => {
      stubLocationAssign()
      stubGraphQL({ Logout: { pending: true } })
      await renderRoute('/')

      press('Log out')

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Sign out everywhere' })).toBeDisabled()
      })
      expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
    })
  })

  describe('"Sign out everywhere"', () => {
    it('ends every session on the logout service, then leaves for the login page', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: { data: { logoutAll: true } } })
      await renderRoute('/')

      press('Sign out everywhere')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login')
      })

      expect(stub.calls).toEqual([
        {
          operationName: 'LogoutAll',
          variables: {},
          url: ENDPOINT.logout,
          method: 'POST',
          authorization: 'Bearer access:tok-1',
          credentials: 'include'
        }
      ])
      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    // `logoutAll` names the admin by the session behind the access token, so an expired one answers 498 and the exchange
    // mends it: one refresh, and the same request again with the new token.
    it('refreshes and sends again when the access token has expired', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: [expired, { data: { logoutAll: true } }], Refresh: minted('tok-2') })
      await renderRoute('/')

      press('Sign out everywhere')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login')
      })

      expect(stub.calls.map((call) => [call.operationName, call.authorization])).toEqual([
        ['LogoutAll', 'Bearer access:tok-1'],
        ['Refresh', 'Bearer access:tok-1'],
        ['LogoutAll', 'Bearer access:tok-2']
      ])
    })

    it.each([
      ['a server error', refusedBy(500, 'Internal Server Error')],
      ['a service that cannot be reached', { networkError: 'offline' }]
    ])('leaves all the same after %s', async (_label, reply) => {
      const assign = stubLocationAssign()
      stubGraphQL({ LogoutAll: reply })
      await renderRoute('/')

      press('Sign out everywhere')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login')
      })

      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    it('does not touch the single-session logout', async () => {
      stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: { data: { logoutAll: true } } })
      await renderRoute('/')

      press('Sign out everywhere')
      await waitFor(() => {
        expect(callsOf(stub.calls, 'LogoutAll')).toHaveLength(1)
      })

      expect(callsOf(stub.calls, 'Logout')).toEqual([])
    })
  })

  it('never puts a token in the page or in web storage', async () => {
    stubLocationAssign()
    stubGraphQL({ Logout: { data: { logout: true } } })
    await renderRoute('/')

    expect(document.body.innerHTML).not.toContain('tok-1')

    press('Log out')
    await waitFor(() => {
      expect(getAccessToken()).toBeNull()
    })

    expect(window.localStorage).toHaveLength(0)
    expect(window.sessionStorage).toHaveLength(0)
  })
})

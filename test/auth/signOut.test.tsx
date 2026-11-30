import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { leaveSession } from '@/auth/leaveSession'
import { getSession } from '@/auth/session'

import { press } from '../helpers/forms'
import { graphQLError, refusedBy, stubGraphQL } from '../helpers/graphql'
import { expectOff, expectOn } from '../helpers/icons'
import { stubLocationAssign } from '../helpers/location'
import { renderRoute } from '../helpers/render'

const expired = { errors: [graphQLError('Invalid token', undefined, 498)], status: 498 }

const minted = (accessToken: string) => ({ data: { refresh: { status: true, accessToken } } })

/**
 * "Sign out everywhere" asks first. The trigger in the header opens the dialog; while it is open the page behind it is
 * hidden from the accessibility tree, so the dialog's own confirm button is looked up inside it.
 */
const signOutEverywhere = (): void => {
  press('Sign out everywhere')
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Sign out everywhere' }))
}

const callsOf = (calls: readonly { operationName: string }[], ...names: string[]) =>
  calls.filter((call) => names.includes(call.operationName))

describe('signing out from the header', () => {
  describe('"Log out"', () => {
    it('ends this session on the logout service, then leaves for the login page', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ Logout: { data: { logout: true } } })
      await renderRoute('/settings')

      press('Log out of this session')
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
      await renderRoute('/settings')

      press('Log out of this session')
      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
      })

      expect(assign).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-1')
    })

    // The admin leaves whatever happens, and is told when the server did not say that the session ended.
    it.each([
      ['a server error', refusedBy(500, 'Internal Server Error')],
      ['a gateway error', refusedBy(502, 'Bad Gateway')],
      ['a service that cannot be reached', { networkError: 'offline' }],
      ['a refusal of the token', refusedBy(401, 'Unauthorized')],
      ['an answer of false', { data: { logout: false } }],
      ['an answer with nothing in it', {}]
    ])('leaves all the same after %s, and says it was not confirmed', async (_label, reply) => {
      const assign = stubLocationAssign()
      stubGraphQL({ Logout: reply })
      await renderRoute('/settings')

      press('Log out of this session')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login?signout=unconfirmed')
      })

      expect(assign).toHaveBeenCalledTimes(1)
      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    // The session can end under the call (its refresh refused) and leave first: that departure must say it too, or the
    // page loads without the notice before the sign-out has had its answer.
    it('says it was not confirmed even when the session ends first', async () => {
      const assign = stubLocationAssign()
      stubGraphQL({ Logout: { pending: true } })
      await renderRoute('/settings')
      press('Log out of this session')
      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
      })

      leaveSession()

      expect(assign).toHaveBeenCalledExactlyOnceWith('/login?signout=unconfirmed')
    })

    it('refreshes first when the page was reloaded and holds no access token', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ Refresh: minted('tok-2'), Logout: { data: { logout: true } } })
      await renderRoute('/settings', { token: null })

      press('Log out of this session')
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
      const { onSessionLost } = await renderRoute('/settings', { token: null })

      press('Log out of this session')
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login?signout=unconfirmed')
      })

      expect(onSessionLost).toHaveBeenCalled()
      expect(getAccessToken()).toBeNull()
    })

    it('sends one request however often the button is pressed', async () => {
      stubLocationAssign()
      const stub = stubGraphQL({ Logout: { pending: true } })
      await renderRoute('/settings')

      press('Log out of this session')
      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
      })
      fireEvent.click(screen.getByRole('button', { name: 'Log out of this session' }))
      fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))

      expect(callsOf(stub.calls, 'Logout', 'LogoutAll')).toHaveLength(1)
    })

    it('turns both buttons off while it runs', async () => {
      stubLocationAssign()
      stubGraphQL({ Logout: { pending: true } })
      await renderRoute('/settings')

      press('Log out of this session')

      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Sign out everywhere' }))
      })
      expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
    })
  })

  describe('"Sign out everywhere"', () => {
    it('ends every session on the logout service, then leaves for the login page', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: { data: { logoutAll: true } } })
      await renderRoute('/settings')

      signOutEverywhere()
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
      await renderRoute('/settings')

      signOutEverywhere()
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
      ['a gateway error', refusedBy(502, 'Bad Gateway')],
      ['a service that cannot be reached', { networkError: 'offline' }],
      ['an answer of false', { data: { logoutAll: false } }]
    ])('leaves all the same after %s, and says it was not confirmed', async (_label, reply) => {
      const assign = stubLocationAssign()
      stubGraphQL({ LogoutAll: reply })
      await renderRoute('/settings')

      signOutEverywhere()
      await waitFor(() => {
        expect(assign).toHaveBeenCalledWith('/login?signout=unconfirmed')
      })

      expect(assign).toHaveBeenCalledTimes(1)
      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
    })

    // The finding's own case: the token has expired and the refresh is rate limited, so nothing was ended anywhere.
    it('says it was not confirmed when the token has expired and the refresh is rate-limited', async () => {
      const assign = stubLocationAssign()
      stubGraphQL({ LogoutAll: expired, Refresh: refusedBy(429, 'Too Many Requests') })
      await renderRoute('/settings')

      signOutEverywhere()

      await waitFor(() => {
        expect(assign).toHaveBeenCalledExactlyOnceWith('/login?signout=unconfirmed')
      })
    })

    it('asks first, and sends nothing while the dialog is open', async () => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: { data: { logoutAll: true } } })
      await renderRoute('/settings')

      press('Sign out everywhere')

      expect(screen.getByRole('alertdialog', { name: 'Sign out everywhere?' })).toHaveAccessibleDescription(
        'Every session of this account ends, this one included.'
      )
      expect(stub.calls).toEqual([])
      expect(assign).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-1')
    })

    it.each([
      [
        '"Cancel sign-out"',
        (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel sign-out' }))
      ],
      ['Escape', (dialog: HTMLElement) => fireEvent.keyDown(dialog, { key: 'Escape' })]
    ])('stays signed in when the dialog is dismissed with %s', async (_label, dismiss) => {
      const assign = stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: { data: { logoutAll: true } } })
      await renderRoute('/settings')
      press('Sign out everywhere')

      dismiss(screen.getByRole('alertdialog'))

      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expectOn(screen.getByRole('button', { name: 'Sign out everywhere' }))
      expect(stub.calls).toEqual([])
      expect(assign).not.toHaveBeenCalled()
      expect(getAccessToken()).toBe('tok-1')
      expect(getSession()).toEqual({ email: 'admin@example.test' })
    })

    it('turns both buttons off while it runs', async () => {
      stubLocationAssign()
      stubGraphQL({ LogoutAll: { pending: true } })
      await renderRoute('/settings')

      signOutEverywhere()

      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Sign out everywhere' }))
      })
      expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
    })

    it('does not touch the single-session logout', async () => {
      stubLocationAssign()
      const stub = stubGraphQL({ LogoutAll: { data: { logoutAll: true } } })
      await renderRoute('/settings')

      signOutEverywhere()
      await waitFor(() => {
        expect(callsOf(stub.calls, 'LogoutAll')).toHaveLength(1)
      })

      expect(callsOf(stub.calls, 'Logout')).toEqual([])
    })
  })

  it('never puts a token in the page or in web storage', async () => {
    stubLocationAssign()
    stubGraphQL({ Logout: { data: { logout: true } } })
    await renderRoute('/settings')

    expect(document.body.innerHTML).not.toContain('tok-1')

    press('Log out of this session')
    await waitFor(() => {
      expect(getAccessToken()).toBeNull()
    })

    expect(window.localStorage).toHaveLength(0)
    expect(window.sessionStorage).toHaveLength(0)
  })
})

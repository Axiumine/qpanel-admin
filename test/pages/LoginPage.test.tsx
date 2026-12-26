import { act, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'
import { IconLogIn } from '@/components/ui/icons'

import { fill, press, tick } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { loginAdminOk, refusedBy, setupStatus, stubGraphQL } from '../helpers/graphql'
import { expectPasswordToggle, expectWordButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { describeStatusUnreadable } from '../helpers/setupStatus'
import { expectSignedIn } from '../helpers/signedIn'

const SIGNED_OUT = { token: null, session: null } as const

/** A made-up password: obviously not a real one, and not the shape of any vendor's key. */
const PASSWORD = 'a made-up password'

const fillIn = (email = 'admin@example.test', password = PASSWORD) => {
  fill('Email', email)
  fill('Password', password)
}

const loginCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'LoginAdmin')

describe('the login page', () => {
  describe('before it knows whether the instance is set up', () => {
    it('says so, and shows no form yet', async () => {
      stubGraphQL({ SetupStatus: { pending: true } })
      const { container } = await renderRoute('/login', SIGNED_OUT)

      expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Checking the instance…')
      expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
      expect(container).toMatchSnapshot()
    })

    it('asks the public service, signed out, and bypasses the document cache', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true) })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(stub.calls).toEqual([
        {
          operationName: 'SetupStatus',
          variables: {},
          url: ENDPOINT.publicAuthorization,
          method: 'POST',
          authorization: null,
          credentials: 'include'
        }
      ])
    })
  })

  describe('with an admin account', () => {
    it('shows the form', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      const { container } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
      expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Keep me signed in for 30 days')).not.toBeChecked()
      expect(screen.getByRole('button', { name: 'Login' })).toHaveAttribute('type', 'submit')
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(container).toMatchSnapshot()
      expectWordButton(screen.getByRole('button', { name: 'Login' }), 'Login', IconLogIn)
      expect(screen.getByRole('button', { name: 'Login' }).parentElement).toHaveClass('flex', 'justify-end')
      expectPasswordToggle(screen.getByLabelText('Password'), 'password')
    })

    it('has no sidebar and no header', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    })
  })

  // The answer is read from the service every time the page opens. A document cache would keep it for the rest of the
  // page load: an admin who has just been created would still be told there is none. The visitor here is signed in, so
  // that the page can be left for the dashboard and come back to, with no other page asking the same question between.
  describe('the status check', () => {
    it('asks the service again each time the page opens, and never answers from the cache', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true), GlobalStats: { pending: true } })
      const { router } = await renderRoute('/login')
      await screen.findByLabelText('Email')

      await router.navigate({ to: '/' })
      await screen.findByRole('heading', { name: 'Dashboard' })
      await router.navigate({ to: '/login' })
      await screen.findByLabelText('Email')

      expect(stub.calls.map((call) => call.operationName)).toEqual(['SetupStatus', 'GlobalStats', 'SetupStatus'])
    })
  })

  describe('with no admin account yet', () => {
    it('sends the visitor to the first-run setup', async () => {
      stubGraphQL({ SetupStatus: setupStatus(false) })
      const { router } = await renderRoute('/login', SIGNED_OUT)

      await screen.findByLabelText('Setup token')

      expect(router.state.location.pathname).toBe('/setup')
    })

    // Replaced, not pushed: Back from the setup form must not land on a page that sends the visitor straight forward again.
    it('replaces the login page in the history', async () => {
      stubGraphQL({ SetupStatus: setupStatus(false) })
      const { router } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Setup token')

      expect(router.history.length).toBe(1)
    })
  })

  describeStatusUnreadable('/login', 'Email')

  describe('after a sign-out the server did not confirm', () => {
    const NOTICE =
      'The server did not confirm the sign-out, so a session may still be open. Log in and use "Sign out everywhere" to end every session.'

    it('says so, in one fixed sentence, above the form', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      await renderRoute('/login?signout=unconfirmed', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(await screen.findByRole('alert')).toHaveTextContent(NOTICE, { normalizeWhitespace: false })
    })

    it('says so when the address comes to say it with the form already up', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      const { router } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      await act(() => router.navigate({ to: '/login', search: { signout: 'unconfirmed' } }))

      expect(await screen.findByRole('alert')).toHaveTextContent(NOTICE, { normalizeWhitespace: false })
    })

    // The address is input: nothing of it is ever shown, and any other value says nothing.
    it('says nothing for any other value in the address', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      await renderRoute('/login?signout=you-were-hacked', SIGNED_OUT)
      await screen.findByLabelText('Email')

      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('still signs the admin in, to the dashboard', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-9') })
      await renderRoute('/login?signout=unconfirmed', SIGNED_OUT)
      await screen.findByLabelText('Email')
      fillIn()
      press('Login')

      await screen.findByRole('heading', { name: 'Dashboard' })
      expect(getAccessToken()).toBe('tok-9')
    })
  })

  describe('submitting', () => {
    it('logs in: the credentials go to the public service, the token to the store, the admin to the dashboard', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      const { router, onSessionLost } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')

      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(loginCalls(stub.calls)).toEqual([
        {
          operationName: 'LoginAdmin',
          variables: { email: 'admin@example.test', password: PASSWORD, rememberMe: false },
          url: ENDPOINT.publicAuthorization,
          method: 'POST',
          authorization: null,
          credentials: 'include'
        }
      ])
      expectSignedIn({ router, onSessionLost })
    })

    it('sends the email trimmed and lower-case', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn('  Admin@Example.TEST ')
      press('Login')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(loginCalls(stub.calls)[0]?.variables.email).toBe('admin@example.test')
      expect(getSession()).toEqual({ email: 'admin@example.test' })
    })

    it('sends the password as typed, spaces and all', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn('admin@example.test', '  a made-up password  ')
      press('Login')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(loginCalls(stub.calls)[0]?.variables.password).toBe('  a made-up password  ')
    })

    it('asks for a 30-day session when the box is ticked, and for one day when it is not', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      tick('Keep me signed in for 30 days')
      expect(screen.getByLabelText('Keep me signed in for 30 days')).toBeChecked()
      press('Login')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(loginCalls(stub.calls)[0]?.variables.rememberMe).toBe(true)
    })

    it('goes back to where the guard turned the admin away', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      const { router } = await renderRoute('/login?redirect=%2Fclients%3Fpage%3D2', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')

      await waitFor(() => {
        expect(router.state.location.href).toBe('/clients?page=2')
      })
    })

    it.each([
      ['an absolute URL of another site', 'https%3A%2F%2Fevil.example%2Fphish'],
      ['a protocol-relative URL', '%2F%2Fevil.example'],
      ['the login page itself', '%2Flogin']
    ])('goes to the dashboard, not to %s', async (_label, redirect) => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      const { router } = await renderRoute(`/login?redirect=${redirect}`, SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(router.state.location.pathname).toBe('/')
    })

    it('writes nothing to web storage', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: loginAdminOk('tok-1') })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      tick('Keep me signed in for 30 days')
      press('Login')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(window.localStorage).toHaveLength(0)
      expect(window.sessionStorage).toHaveLength(0)
    })

    it('keeps the button off while the request is in flight', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: { pending: true } })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled()
      press('Login')

      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Login' })).toBeDisabled()
      })
    })
  })

  describe('when the fields are not filled in', () => {
    it('says what is missing, sends nothing, and marks the fields', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(true) })
      const { container } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      press('Login')

      expect(await screen.findByText('Enter your email address.')).toBeInTheDocument()
      expect(screen.getByText('Enter your password.')).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInvalid()
      expect(screen.getByLabelText('Password')).toBeInvalid()
      expect(loginCalls(stub.calls)).toEqual([])
      expect(container).toMatchSnapshot()
    })

    it('ties each message to its field', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      press('Login')
      await screen.findByText('Enter your email address.')

      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription('Enter your email address.')
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.')
    })

    it('does not mark a field that is fine', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fill('Email', 'admin@example.test')
      press('Login')
      await screen.findByText('Enter your password.')

      expect(screen.getByLabelText('Email')).toBeValid()
      expect(screen.queryByText('Enter your email address.')).not.toBeInTheDocument()
    })
  })

  describe('when the service refuses', () => {
    it('says one sentence for a wrong email or a wrong password, and leaves the admin where they are', async () => {
      stubGraphQL({
        SetupStatus: setupStatus(true),
        LoginAdmin: refusedBy(401, 'Unauthorized', 'Invalid email or password. Check both and try again.')
      })
      const { router, onSessionLost, container } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')

      expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password. Check both and try again.')
      expect(router.state.location.pathname).toBe('/login')
      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
      // A 401 from the public endpoint is a wrong password, not a lost session: nothing may reload the page under the form.
      expect(onSessionLost).not.toHaveBeenCalled()
      expect(container).toMatchSnapshot()
    })

    it('keeps the email and empties the password', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: refusedBy(401, 'Unauthorized') })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')
      await screen.findByRole('alert')

      expect(screen.getByLabelText('Email')).toHaveValue('admin@example.test')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(document.body.innerHTML).not.toContain(PASSWORD)
    })

    it('asks for the password in its own words when pressed again with nothing typed', async () => {
      const { calls } = stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: refusedBy(401, 'Unauthorized') })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')
      fillIn()
      press('Login')
      await screen.findByRole('alert')

      press('Login')

      expect(await screen.findByText('Enter your password.')).toBeInTheDocument()
      expect(screen.queryByText(/Invalid input/u)).not.toBeInTheDocument()
      expect(loginCalls(calls)).toHaveLength(1)
    })

    it('does not say which field was wrong, whatever the service says', async () => {
      stubGraphQL({
        SetupStatus: setupStatus(true),
        LoginAdmin: refusedBy(401, 'Unauthorized', 'There is no admin with this email address.')
      })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Invalid email or password. Check both and try again.')
      expect(alert).not.toHaveTextContent(/no admin/i)
    })

    it.each([
      [
        'a rate limit',
        refusedBy(429, 'Too Many Requests', 'Too many attempts. Try again later.'),
        'Too many attempts. Try again later.'
      ],
      [
        'a server error',
        refusedBy(500, 'Internal Server Error', 'Error reported to Dev Team.'),
        'Could not log in. Try again in a moment.'
      ],
      ['an unreachable service', { networkError: 'offline' }, 'Could not log in. Try again in a moment.']
    ])('says what happened on %s', async (_label, reply, message) => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: reply })
      const { onSessionLost } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')

      expect(await screen.findByRole('alert')).toHaveTextContent(message)
      expect(screen.getByRole('alert')).not.toHaveTextContent(/dev team|offline/i)
      expect(onSessionLost).not.toHaveBeenCalled()
    })

    it('answers an answer with no token as a failure, not as a sign-in', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true), LoginAdmin: { data: null } })
      const { router } = await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not log in. Try again in a moment.')
      expect(router.state.location.pathname).toBe('/login')
      expect(getSession()).toBeNull()
    })

    it('lets the admin try again, and clears the old message while the new request runs', async () => {
      stubGraphQL({
        SetupStatus: setupStatus(true),
        LoginAdmin: [refusedBy(401, 'Unauthorized'), { pending: true }]
      })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')
      await screen.findByRole('alert')

      fill('Password', 'another made-up password')
      press('Login')

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    it('signs in on the second try', async () => {
      const stub = stubGraphQL({
        SetupStatus: setupStatus(true),
        LoginAdmin: [refusedBy(401, 'Unauthorized'), loginAdminOk('tok-2')]
      })
      await renderRoute('/login', SIGNED_OUT)
      await screen.findByLabelText('Email')

      fillIn()
      press('Login')
      await screen.findByRole('alert')

      fill('Password', 'another made-up password')
      press('Login')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(loginCalls(stub.calls).map((call) => call.variables.password)).toEqual([PASSWORD, 'another made-up password'])
      expect(getAccessToken()).toBe('tok-2')
    })
  })
})

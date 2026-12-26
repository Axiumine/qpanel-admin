import { screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'

import { fill, press } from '../helpers/forms'
import type { GraphQLCall } from '../helpers/graphql'
import { refusedBy, setupAdminOk, setupStatus, stubGraphQL } from '../helpers/graphql'
import { expectPasswordToggle, expectSaveButton, expectSaveOff } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { describeStatusUnreadable } from '../helpers/setupStatus'
import { expectSignedIn } from '../helpers/signedIn'
import { findToast } from '../helpers/toasts'

const SIGNED_OUT = { token: null, session: null } as const

/** Made-up secrets: obvious sentences, not the shape of any vendor's key. */
const PASSWORD = 'A made-up password 1!'
const SETUP_TOKEN = 'a made-up setup token'

const fillIn = (overrides: Partial<Record<'Email' | 'Password' | 'Repeat the password' | 'Setup token', string>> = {}) => {
  const password = overrides.Password ?? PASSWORD

  fill('Email', overrides.Email ?? 'admin@example.test')
  fill('Password', password)
  fill('Repeat the password', overrides['Repeat the password'] ?? password)
  fill('Setup token', overrides['Setup token'] ?? SETUP_TOKEN)
}

const setupCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'SetupAdmin')

const openSetup = async (replies: Parameters<typeof stubGraphQL>[0]) => {
  const stub = stubGraphQL({ SetupStatus: setupStatus(false), ...replies })
  const rendered = await renderRoute('/setup', SIGNED_OUT)
  await screen.findByLabelText('Setup token')
  return { stub, ...rendered }
}

describe('the setup page', () => {
  describe('before it knows whether the instance is set up', () => {
    it('says so, and shows no form yet', async () => {
      stubGraphQL({ SetupStatus: { pending: true } })
      const { container } = await renderRoute('/setup', SIGNED_OUT)

      expect(screen.getByRole('heading', { level: 1, name: 'First-run setup' })).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Checking the instance…')
      expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
      expect(container).toMatchSnapshot()
    })

    it('asks the public service, signed out', async () => {
      const { stub } = await openSetup({})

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

  // As on the login page: the answer is read from the service every time the page opens, never from the document cache.
  describe('the status check', () => {
    it('asks the service again each time the page opens, and never answers from the cache', async () => {
      const stub = stubGraphQL({ SetupStatus: setupStatus(false), GlobalStats: { pending: true } })
      const { router } = await renderRoute('/setup')
      await screen.findByLabelText('Setup token')

      await router.navigate({ to: '/' })
      await screen.findByRole('heading', { name: 'Dashboard' })
      await router.navigate({ to: '/setup' })
      await screen.findByLabelText('Setup token')

      expect(stub.calls.map((call) => call.operationName)).toEqual(['SetupStatus', 'GlobalStats', 'SetupStatus'])
    })
  })

  describe('with no admin account yet', () => {
    it('shows the form', async () => {
      const { container } = await openSetup({})

      expect(screen.getByRole('heading', { level: 1, name: 'First-run setup' })).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
      expect(screen.getByLabelText('Email')).toHaveValue('')
      expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Password')).toHaveAttribute('autocomplete', 'new-password')
      expect(screen.getByLabelText('Repeat the password')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Repeat the password')).toHaveAttribute('autocomplete', 'new-password')
      expect(screen.getByLabelText('Setup token')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Setup token')).toHaveAttribute('autocomplete', 'off')
      expect(screen.getByRole('button', { name: 'Save the admin account' })).toHaveAttribute('type', 'submit')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(container).toMatchSnapshot()
      expectSaveButton(screen.getByRole('button', { name: 'Save the admin account' }), 'Save the admin account')
      expectPasswordToggle(screen.getByLabelText('Password'), 'password')
      expectPasswordToggle(screen.getByLabelText('Repeat the password'), 'repeated password')
      expectPasswordToggle(screen.getByLabelText('Setup token'), 'setup token')
    })

    it('has no sidebar and no header', async () => {
      await openSetup({})

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    })

    it('says what the password has to be, until a field message replaces it', async () => {
      await openSetup({})

      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
        'At least 12 characters, mixing three of: lower-case letters, upper-case letters, digits and symbols.'
      )

      fill('Password', 'short')
      press('Save the admin account')

      await screen.findByText('The password must be at least 12 characters long.')
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('The password must be at least 12 characters long.')
    })

    it('says what the setup token is for and where it is', async () => {
      await openSetup({})

      expect(screen.getByLabelText('Setup token')).toHaveAccessibleDescription(
        'A code that only the person who runs the server can see. Copy it from the log of the public authorization service.'
      )
    })

    it('shows each password on its own, and hides it again, without sending anything', async () => {
      const { stub } = await openSetup({})
      fillIn()

      press('Show password')

      expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'text')
      expect(screen.getByLabelText('Password')).toHaveValue(PASSWORD)
      expect(screen.getByLabelText('Repeat the password')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Setup token')).toHaveAttribute('type', 'password')

      press('Show repeated password')
      press('Hide password')

      expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
      expect(screen.getByLabelText('Repeat the password')).toHaveAttribute('type', 'text')
      expect(screen.getByLabelText('Repeat the password')).toHaveValue(PASSWORD)
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(setupCalls(stub.calls)).toEqual([])
    })
  })

  describe('with an admin account already', () => {
    it('sends the visitor to the login page', async () => {
      stubGraphQL({ SetupStatus: setupStatus(true) })
      const { router } = await renderRoute('/setup', SIGNED_OUT)

      await screen.findByLabelText('Password')

      expect(router.state.location.pathname).toBe('/login')
      expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument()
      expect(router.history.length).toBe(1)
    })
  })

  describeStatusUnreadable('/setup', 'Setup token')

  describe('submitting', () => {
    it('creates the admin: the details go to the public service, the token to the store, the admin to the dashboard', async () => {
      const { stub, router, onSessionLost } = await openSetup({ SetupAdmin: setupAdminOk('tok-1') })

      fillIn()
      press('Save the admin account')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(setupCalls(stub.calls)).toEqual([
        {
          operationName: 'SetupAdmin',
          variables: { email: 'admin@example.test', password: PASSWORD, setupToken: SETUP_TOKEN },
          url: ENDPOINT.publicAuthorization,
          method: 'POST',
          authorization: null,
          credentials: 'include'
        }
      ])
      expectSignedIn({ router, onSessionLost })
    })

    it('sends the email trimmed and lower-case, and the token trimmed', async () => {
      const { stub } = await openSetup({ SetupAdmin: setupAdminOk('tok-1') })

      fillIn({ Email: '  Admin@Example.TEST ', 'Setup token': `  ${SETUP_TOKEN}\n` })
      press('Save the admin account')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(setupCalls(stub.calls)[0]?.variables).toEqual({
        email: 'admin@example.test',
        password: PASSWORD,
        setupToken: SETUP_TOKEN
      })
      expect(getSession()).toEqual({ email: 'admin@example.test' })
    })

    it('writes nothing to web storage', async () => {
      await openSetup({ SetupAdmin: setupAdminOk('tok-1') })

      fillIn()
      press('Save the admin account')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(window.localStorage).toHaveLength(0)
      expect(window.sessionStorage).toHaveLength(0)
    })

    it('keeps the button off while the request is in flight', async () => {
      await openSetup({ SetupAdmin: { pending: true } })

      fillIn()
      press('Save the admin account')

      await waitFor(() => {
        expectSaveOff(screen.getByRole('button', { name: 'Save the admin account' }))
      })
    })
  })

  describe('when the fields are wrong', () => {
    it('says what is wrong with each, sends nothing, and marks the fields', async () => {
      const { stub, container } = await openSetup({})

      fillIn({ Email: 'not an email', Password: 'short', 'Setup token': '  ' })
      press('Save the admin account')

      expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument()
      expect(screen.getByText('The password must be at least 12 characters long.')).toBeInTheDocument()
      expect(screen.getByText('Enter the setup token.')).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInvalid()
      expect(screen.getByLabelText('Password')).toBeInvalid()
      expect(screen.getByLabelText('Setup token')).toBeInvalid()
      expect(setupCalls(stub.calls)).toEqual([])
      expect(container).toMatchSnapshot()
    })

    it('refuses two passwords that are not the same, without asking the service', async () => {
      const { stub } = await openSetup({})

      fillIn({ 'Repeat the password': `${PASSWORD}?` })
      press('Save the admin account')

      expect(await screen.findByText('The two passwords are not the same.')).toBeInTheDocument()
      expect(screen.getByLabelText('Repeat the password')).toBeInvalid()
      expect(screen.getByLabelText('Password')).toBeValid()
      expect(setupCalls(stub.calls)).toEqual([])
    })

    it('asks for the password to be repeated', async () => {
      const { stub } = await openSetup({})

      fillIn({ 'Repeat the password': '' })
      press('Save the admin account')

      expect(await screen.findByText('Repeat the password.')).toBeInTheDocument()
      expect(setupCalls(stub.calls)).toEqual([])
    })

    it('does not mark a field that is fine', async () => {
      await openSetup({})

      fillIn({ Email: 'not an email' })
      press('Save the admin account')
      await screen.findByText('Enter a valid email address.')

      expect(screen.getByLabelText('Password')).toBeValid()
      expect(screen.getByLabelText('Repeat the password')).toBeValid()
      expect(screen.getByLabelText('Setup token')).toBeValid()
    })

    it('refuses a password that mixes fewer than three classes, without asking the service', async () => {
      const { stub } = await openSetup({})

      fillIn({ Password: 'alllowercaseletters' })
      press('Save the admin account')

      expect(await screen.findByText(/must mix at least three of/)).toBeInTheDocument()
      expect(setupCalls(stub.calls)).toEqual([])
    })
  })

  describe('when the service refuses', () => {
    it('says its own sentence for a password it refuses, and empties the secrets but not the email', async () => {
      const { router, onSessionLost, container } = await openSetup({
        SetupAdmin: refusedBy(400, 'Bad Request', 'The password must not contain the name part of your email address.')
      })

      fillIn({ Email: 'administrator@example.test', Password: 'Administrator-1234' })
      press('Save the admin account')

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The account was not created: the email address or the password breaks a rule. Check both and try again.'
      )
      expect(document.body.textContent).not.toContain('name part')
      expect(router.state.location.pathname).toBe('/setup')
      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
      expect(onSessionLost).not.toHaveBeenCalled()
      expect(screen.getByLabelText('Email')).toHaveValue('administrator@example.test')
      expect(screen.getByLabelText('Password')).toHaveValue('')
      expect(screen.getByLabelText('Repeat the password')).toHaveValue('')
      expect(screen.getByLabelText('Setup token')).toHaveValue('')
      expect(document.body.innerHTML).not.toContain('Administrator-1234')
      expect(document.body.innerHTML).not.toContain(SETUP_TOKEN)
      expect(container).toMatchSnapshot()
    })

    it('asks for the emptied fields in its own words when pressed again with nothing typed', async () => {
      const { stub } = await openSetup({ SetupAdmin: refusedBy(403, 'Forbidden') })
      fillIn()
      press('Save the admin account')
      await screen.findAllByRole('alert')

      press('Save the admin account')

      expect(await screen.findByText('Repeat the password.')).toBeInTheDocument()
      expect(screen.getByText('Enter the setup token.')).toBeInTheDocument()
      expect(screen.queryByText(/Invalid input/u)).not.toBeInTheDocument()
      expect(setupCalls(stub.calls)).toHaveLength(1)
    })

    it('says the setup token is not valid, and says nothing else about it', async () => {
      await openSetup({ SetupAdmin: refusedBy(403, 'Forbidden', 'Whatever else the service says.') })

      fillIn()
      press('Save the admin account')

      const sentence = 'The setup token is not valid. Copy it again from the log of the public authorization service.'
      await findToast(sentence, 'error')
      // The one refusal that names its field: it says it too.
      expect(screen.getByLabelText('Setup token')).toBeInvalid()
      expect(screen.getByLabelText('Setup token')).toHaveAccessibleDescription(sentence)
      expect(document.body.textContent).not.toMatch(/whatever/i)
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })

    it('says the account exists, and points at the login page', async () => {
      const { container } = await openSetup({
        SetupAdmin: refusedBy(409, 'Conflict', 'The admin account already exists. Log in instead.')
      })

      fillIn()
      press('Save the admin account')

      expect(await screen.findByRole('alert')).toHaveTextContent('The admin account already exists. Log in instead.')
      expect(screen.getByRole('link', { name: 'Go to the login page' })).toHaveAttribute('href', '/login')
      expect(container).toMatchSnapshot()
    })

    it.each([
      ['a rate limit', refusedBy(429, 'Too Many Requests'), 'Too many attempts. Try again later.'],
      [
        'a server error',
        refusedBy(500, 'Internal Server Error', 'Error reported to Dev Team.'),
        'Could not create the account. Try again in a moment.'
      ],
      ['an unreachable service', { networkError: 'offline' }, 'Could not create the account. Try again in a moment.']
    ])('says what happened on %s', async (_label, reply, message) => {
      await openSetup({ SetupAdmin: reply })

      fillIn()
      press('Save the admin account')

      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent(message)
      expect(alert).not.toHaveTextContent(/dev team|offline/i)
      // None of these names a field: the token is not marked.
      expect(screen.getByLabelText('Setup token')).toBeValid()
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })

    it('answers an answer with no token as a failure, not as a sign-in', async () => {
      const { router } = await openSetup({ SetupAdmin: { data: null } })

      fillIn()
      press('Save the admin account')

      expect(await screen.findByRole('alert')).toHaveTextContent('Could not create the account. Try again in a moment.')
      expect(router.state.location.pathname).toBe('/setup')
      expect(getSession()).toBeNull()
    })

    it('clears the old message, and the login link, while the next request runs', async () => {
      await openSetup({
        SetupAdmin: [refusedBy(409, 'Conflict'), { pending: true }]
      })

      fillIn()
      press('Save the admin account')
      await screen.findByRole('link', { name: 'Go to the login page' })

      fillIn()
      press('Save the admin account')

      await waitFor(() => {
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
    })

    it('creates the admin on the second try', async () => {
      const { stub } = await openSetup({
        SetupAdmin: [refusedBy(403, 'Forbidden'), setupAdminOk('tok-2')]
      })

      fillIn({ 'Setup token': 'the wrong one' })
      press('Save the admin account')
      await screen.findAllByRole('alert')

      fill('Password', PASSWORD)
      fill('Repeat the password', PASSWORD)
      fill('Setup token', SETUP_TOKEN)
      press('Save the admin account')
      await screen.findByRole('heading', { name: 'Dashboard' })

      expect(setupCalls(stub.calls).map((call) => call.variables.setupToken)).toEqual(['the wrong one', SETUP_TOKEN])
      expect(getAccessToken()).toBe('tok-2')
    })
  })
})

import { createMemoryHistory } from '@tanstack/react-router'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'
import { IconCheck, IconLogIn } from '@/components/ui/icons'

import { press } from '../helpers/forms'
import type { GraphQLCall, GraphQLReplies } from '../helpers/graphql'
import { codedError, refusedBy, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff, expectOn } from '../helpers/icons'
import { stubLocationAssign } from '../helpers/location'
import type { RenderOptions } from '../helpers/render'
import { renderRoute } from '../helpers/render'

const SIGNED_OUT = { token: null, session: null } as const

/** A made-up link token: an obvious sentence of base64url characters, not the shape of any vendor's key. */
const LINK_TOKEN = 'a-made-up-link-token_for-the-tests'
const LINK = `/confirm-email?token=${LINK_TOKEN}`

const CONFIRMED = { data: { confirmEmailChange: true } }

const confirmCalls = (calls: readonly GraphQLCall[]) => calls.filter((call) => call.operationName === 'ConfirmEmailChange')

/** The page at its link, with the service answering as given. A page that asks for no session never runs the restorer. */
const openLink = async (replies: GraphQLReplies = { ConfirmEmailChange: CONFIRMED }, options: RenderOptions = SIGNED_OUT) => {
  const stub = stubGraphQL(replies)
  const restoreSession = vi.fn(() => Promise.resolve(false))
  const rendered = await renderRoute(LINK, options, restoreSession)

  return { stub, restoreSession, ...rendered }
}

describe('the confirm-email page', () => {
  describe('at its link', () => {
    it('asks for a press, and asks the service nothing before it', async () => {
      const { stub, restoreSession, container } = await openLink()

      expect(screen.getByRole('heading', { level: 1, name: 'Confirm email change' })).toBeInTheDocument()
      expectOn(screen.getByRole('button', { name: 'Confirm new email address' }))
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      expect(stub.calls).toEqual([])
      expect(restoreSession).not.toHaveBeenCalled()
      expect(container).toMatchSnapshot()
      expectIconButton(
        screen.getByRole('button', { name: 'Confirm new email address' }),
        'Confirm new email address',
        IconCheck,
        'primary'
      )
    })

    it('has no sidebar and no header, and sits outside the guard of the signed-in pages', async () => {
      await openLink()

      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    })

    it('is the same page for an admin who is signed in', async () => {
      const { stub } = await openLink({ ConfirmEmailChange: CONFIRMED }, {})

      expectOn(screen.getByRole('button', { name: 'Confirm new email address' }))
      expect(stub.calls).toEqual([])
    })
  })

  describe('the address bar', () => {
    it('loses the token as soon as the page has it, replacing the history entry instead of adding one', async () => {
      const history = createMemoryHistory({ initialEntries: [LINK] })
      const replace = vi.spyOn(history, 'replace')
      const { router } = await openLink(undefined, { history })

      await waitFor(() => {
        expect(router.state.location.href).toBe('/confirm-email')
      })

      expect(router.state.location.search).toEqual({})
      expect(router.history.location.search).toBe('')
      expect(router.history.length).toBe(1)
      expect(replace).toHaveBeenCalledTimes(1)
      expect(replace).toHaveBeenCalledWith('/confirm-email')
    })

    it('still has the token for the button after the address is clean', async () => {
      const { stub, router } = await openLink()
      await waitFor(() => {
        expect(router.state.location.href).toBe('/confirm-email')
      })

      press('Confirm new email address')
      await screen.findByRole('status')

      expect(confirmCalls(stub.calls)).toHaveLength(1)
      expect(confirmCalls(stub.calls)[0]?.variables).toEqual({ token: LINK_TOKEN })
    })

    it('does not touch the address of a page that has no token to take out of it', async () => {
      const history = createMemoryHistory({ initialEntries: ['/confirm-email'] })
      const replace = vi.spyOn(history, 'replace')
      await openLink(undefined, { history })

      // The toast is drawn by an effect, after the page: a loaded runner can get here first.
      expect(await screen.findByRole('alert')).toBeInTheDocument()
      expect(replace).not.toHaveBeenCalled()
    })

    it('never puts the token in the page or in web storage', async () => {
      stubLocationAssign()
      await openLink()

      expect(document.body.innerHTML).not.toContain(LINK_TOKEN)

      press('Confirm new email address')
      await screen.findByRole('status')

      expect(document.body.innerHTML).not.toContain(LINK_TOKEN)
      expect(window.localStorage).toHaveLength(0)
      expect(window.sessionStorage).toHaveLength(0)
    })
  })

  describe('pressing the button', () => {
    it('sends the token to the public service, signed out, and nothing else', async () => {
      const { stub } = await openLink()

      press('Confirm new email address')
      await screen.findByRole('status')

      expect(stub.calls).toEqual([
        {
          operationName: 'ConfirmEmailChange',
          variables: { token: LINK_TOKEN },
          url: ENDPOINT.publicAuthorization,
          method: 'POST',
          authorization: null,
          credentials: 'include'
        }
      ])
    })

    // An admin who is signed in sends no access token either: the public endpoint is never sent one.
    it('sends no access token when the admin is signed in', async () => {
      const { stub } = await openLink({ ConfirmEmailChange: CONFIRMED }, {})

      press('Confirm new email address')
      await screen.findByRole('status')

      expect(stub.calls.map((call) => call.authorization)).toEqual([null])
    })

    it('turns the button off while the call is out, and sends one request however often it is pressed', async () => {
      const { stub } = await openLink({ ConfirmEmailChange: { pending: true } })

      press('Confirm new email address')
      await waitFor(() => {
        expectOff(screen.getByRole('button', { name: 'Confirm new email address' }))
      })
      fireEvent.click(screen.getByRole('button', { name: 'Confirm new email address' }))

      expect(confirmCalls(stub.calls)).toHaveLength(1)
    })
  })

  describe('when the email address has changed', () => {
    it('says so, offers the login page and nothing to confirm again', async () => {
      const assign = stubLocationAssign()
      const { container } = await openLink()

      press('Confirm new email address')

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Your email address has changed. Sign in with the new address.'
      )
      expect(screen.getByRole('link', { name: 'Go to the login page' })).toHaveAttribute('href', '/login')
      expect(screen.queryByRole('button', { name: 'Confirm new email address' })).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      // Loading the login page is the link's job, once it is followed: the page does not leave on its own.
      expect(assign).not.toHaveBeenCalled()
      expect(container).toMatchSnapshot()
    })

    // The service ended every session, this tab's included: what the tab holds is dead whether or not it held any.
    it('drops the access token and the identity of a tab that was signed in', async () => {
      const { onSessionLost } = await openLink({ ConfirmEmailChange: CONFIRMED }, {})
      expect(getAccessToken()).toBe('tok-1')
      expect(getSession()).toEqual({ email: 'admin@example.test' })

      press('Confirm new email address')
      await screen.findByRole('status')

      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
      expect(onSessionLost).not.toHaveBeenCalled()
    })

    it('works the same for a visitor who was never signed in', async () => {
      const { onSessionLost } = await openLink()

      press('Confirm new email address')
      await screen.findByRole('status')

      expect(getAccessToken()).toBeNull()
      expect(getSession()).toBeNull()
      expect(onSessionLost).not.toHaveBeenCalled()
    })
  })

  describe('when the service refuses the token', () => {
    // The service says one thing for an unknown, a used and an expired token. The page says its own sentence.
    const refusedLink = refusedBy(
      400,
      'Bad Request',
      'This link is invalid or has expired. Ask for a new one in Settings. (Ref 4F2A)'
    )

    it('says the link is invalid, offers the login page, and offers no second try', async () => {
      const { container } = await openLink({ ConfirmEmailChange: refusedLink })

      press('Confirm new email address')

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'This link is invalid or has expired. Ask for a new one in Settings.'
      )
      expect(screen.getByRole('alert')).not.toHaveTextContent('Ref 4F2A')
      expect(screen.getByRole('link', { name: 'Go to the login page' })).toHaveAttribute('href', '/login')
      expect(screen.queryByRole('button', { name: (name) => name !== 'Close notification' })).not.toBeInTheDocument()
      expect(screen.queryByText(/Checking|Loading/u)).not.toBeInTheDocument()
      expect(container).toMatchSnapshot()
      expectIconButton(screen.getByRole('link', { name: 'Go to the login page' }), 'Go to the login page', IconLogIn, 'primary')
    })

    it('leaves the session of a tab that was signed in alone', async () => {
      const { onSessionLost } = await openLink({ ConfirmEmailChange: refusedLink }, {})

      press('Confirm new email address')
      await screen.findByRole('alert')

      expect(getAccessToken()).toBe('tok-1')
      expect(getSession()).toEqual({ email: 'admin@example.test' })
      expect(onSessionLost).not.toHaveBeenCalled()
    })
  })

  describe.each([
    ['the rate limit answers', refusedBy(429, 'Too Many Requests'), 'Too many attempts. Try again later.'],
    [
      'the rate limit answers with the resource service code',
      { errors: [codedError('RATE_LIMITED', 'Too many requests.')] },
      'Too many attempts. Try again later.'
    ],
    [
      'the service fails',
      refusedBy(500, 'Internal Server Error'),
      'Could not confirm the new email address. Try again in a moment.'
    ],
    [
      'the service cannot be reached',
      { networkError: 'offline' },
      'Could not confirm the new email address. Try again in a moment.'
    ]
  ])('when %s', (_label, failing, sentence) => {
    it('says so, keeps the token, and lets the admin press again', async () => {
      const { stub } = await openLink({ ConfirmEmailChange: [failing, CONFIRMED] }, {})

      press('Confirm new email address')

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expectOn(screen.getByRole('button', { name: 'Confirm new email address' }))
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      expect(getAccessToken()).toBe('tok-1')
      expect(getSession()).toEqual({ email: 'admin@example.test' })

      press('Confirm new email address')

      expect(await screen.findByRole('status')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(confirmCalls(stub.calls).map((call) => call.variables)).toEqual([{ token: LINK_TOKEN }, { token: LINK_TOKEN }])
    })
  })

  it('clears an old failure when the admin presses again', async () => {
    await openLink({ ConfirmEmailChange: [refusedBy(500, 'Internal Server Error'), { pending: true }] })
    press('Confirm new email address')
    await screen.findByRole('alert')

    press('Confirm new email address')

    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('without a usable token', () => {
    it.each([
      ['no token', '/confirm-email'],
      ['an empty token', '/confirm-email?token='],
      // The router reads a search value as JSON when it can; a token is never a number, so one that arrives as one is
      // not the token of any link this service mailed.
      ['a token the router reads as a number', '/confirm-email?token=1234567890'],
      ['a token repeated, which the router reads as a list', '/confirm-email?token=a&token=b']
    ])('says the link is invalid, sends nothing and offers the login page with %s', async (_label, path) => {
      const stub = stubGraphQL({})
      await renderRoute(path, SIGNED_OUT)

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'This link is invalid or has expired. Ask for a new one in Settings.'
      )
      expect(screen.getByRole('link', { name: 'Go to the login page' })).toHaveAttribute('href', '/login')
      expect(screen.queryByRole('button', { name: (name) => name !== 'Close notification' })).not.toBeInTheDocument()
      expect(stub.calls).toEqual([])
    })
  })
})

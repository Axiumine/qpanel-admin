import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { getAccessToken } from '@/api/tokenStore'
import { getSession } from '@/auth/session'
import { IconMail } from '@/components/ui/icons'

import type { GraphQLCall, GraphQLReply } from '../helpers/graphql'
import { codedError, refusedBy, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectPasswordToggle, expectSaveButton, expectSaveOff, expectWordButton } from '../helpers/icons'
import { stubLocationAssign } from '../helpers/location'
import { registrarsPage } from '../helpers/registrars'
import { renderRoute } from '../helpers/render'
import { findAnyToast, findToast, shownToasts } from '../helpers/toasts'

/** Made-up passwords: obvious sentences, not the shape of any vendor's key. */
const OLD_PASSWORD = 'the made-up old password'
const NEW_PASSWORD = 'A made-up new password 1!'

const passwordForm = () => within(screen.getByRole('region', { name: 'Change password' }))
const emailForm = () => within(screen.getByRole('region', { name: 'Change email address' }))

type Form = ReturnType<typeof passwordForm>

const type = (form: Form, label: string, value: string) => {
  fireEvent.change(form.getByLabelText(label), { target: { value } })
}

const press = (form: Form, name: string) => {
  fireEvent.click(form.getByRole('button', { name }))
}

const fillPassword = (
  overrides: Partial<Record<'Current password' | 'New password' | 'Repeat the new password', string>> = {}
) => {
  type(passwordForm(), 'Current password', overrides['Current password'] ?? OLD_PASSWORD)
  type(passwordForm(), 'New password', overrides['New password'] ?? NEW_PASSWORD)
  type(passwordForm(), 'Repeat the new password', overrides['Repeat the new password'] ?? NEW_PASSWORD)
}

const fillEmail = (newEmail = 'new@example.test', currentPassword = OLD_PASSWORD) => {
  type(emailForm(), 'New email address', newEmail)
  type(emailForm(), 'Current password', currentPassword)
}

/** A request held open by the test: the answer is sent once `release` is called, and the form is in flight until then. */
const hold = () => {
  let release: () => void = () => undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })

  return { gate, release }
}

const callsOf = (calls: readonly GraphQLCall[], name: string) => calls.filter((call) => call.operationName === name)

const changed = (endedSessions: number, signedOut = false) => ({ data: { changePassword: { endedSessions, signedOut } } })
const requested = { data: { requestEmailChange: true } }

const expectPasswordFieldsEmpty = (form: Form, labels: readonly string[]) => {
  for (const label of labels) expect(form.getByLabelText(label)).toHaveValue('')
}

const PASSWORD_LABELS = ['Current password', 'New password', 'Repeat the new password'] as const

describe('the settings page', () => {
  it('shows the two forms, inside the shell', async () => {
    const stub = stubGraphQL({})
    const { container } = await renderRoute('/settings')

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Change password' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Change email address' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveClass('font-semibold')
    expect(stub.calls).toEqual([])
    expect(container).toMatchSnapshot()
    expectSaveButton(screen.getByRole('button', { name: 'Save new password' }), 'Save new password')
    // Nothing is saved by the other form: its button says what the press does, at the same place.
    const send = screen.getByRole('button', { name: 'Send link' })
    expectWordButton(send, 'Send link', IconMail)
    expect(send).toHaveAttribute('type', 'submit')
    expect(send).not.toHaveAttribute('aria-label')
    expect(send.parentElement).toHaveClass('flex', 'justify-end')
    expect(send.closest('form')?.lastElementChild).toBe(send.parentElement)
    expectPasswordToggle(passwordForm().getByLabelText('Current password'), 'current password')
    expectPasswordToggle(passwordForm().getByLabelText('New password'), 'new password')
    expectPasswordToggle(passwordForm().getByLabelText('Repeat the new password'), 'repeated new password')
    expectPasswordToggle(emailForm().getByLabelText('Current password'), 'password for the email change')
  })

  it('is one click away from the sidebar', async () => {
    stubGraphQL({})
    const { router } = await renderRoute('/')

    fireEvent.click(screen.getByRole('link', { name: 'Settings' }))

    await screen.findByRole('heading', { level: 1, name: 'Settings' })
    expect(router.state.location.pathname).toBe('/settings')
  })

  describe('changing the password', () => {
    describe('before anything is sent', () => {
      it('asks for the fields that are empty, and sends nothing', async () => {
        const stub = stubGraphQL({})
        await renderRoute('/settings')

        press(passwordForm(), 'Save new password')

        await waitFor(() => {
          expect(passwordForm().getAllByRole('alert')).toHaveLength(3)
        })
        expect(passwordForm().getByText('Enter your current password.')).toBeInTheDocument()
        expect(passwordForm().getByText('The password must be at least 12 characters long.')).toBeInTheDocument()
        expect(passwordForm().getByText('Repeat the new password.')).toBeInTheDocument()
        expect(stub.calls).toEqual([])
      })

      it('says when the two new passwords differ, and sends nothing', async () => {
        const stub = stubGraphQL({})
        await renderRoute('/settings')

        fillPassword({ 'Repeat the new password': `${NEW_PASSWORD}2` })
        press(passwordForm(), 'Save new password')

        expect(await passwordForm().findByText('The two new passwords are not the same.')).toBeInTheDocument()
        expect(stub.calls).toEqual([])
      })

      it('holds the new password to the policy, in the words of the services', async () => {
        const stub = stubGraphQL({})
        await renderRoute('/settings')

        fillPassword({ 'New password': 'short', 'Repeat the new password': 'short' })
        press(passwordForm(), 'Save new password')

        expect(await passwordForm().findByText('The password must be at least 12 characters long.')).toBeInTheDocument()
        expect(stub.calls).toEqual([])
      })

      it('holds it to the name part of the email too, when the email is known', async () => {
        const stub = stubGraphQL({})
        await renderRoute('/settings')

        fillPassword({ 'New password': 'My-admin-pass-9', 'Repeat the new password': 'My-admin-pass-9' })
        press(passwordForm(), 'Save new password')

        expect(
          await passwordForm().findByText('The password must not contain the name part of your email address.')
        ).toBeInTheDocument()
        expect(stub.calls).toEqual([])
      })

      // The service enforces the name rule either way, and answers WEAK_PASSWORD.
      it('leaves the name part to the service while the email is not known', async () => {
        const stub = stubGraphQL({ Me: { pending: true }, ChangePassword: changed(0) })
        await renderRoute('/settings', { session: { email: null } })

        fillPassword({ 'New password': 'My-admin-pass-9', 'Repeat the new password': 'My-admin-pass-9' })
        press(passwordForm(), 'Save new password')

        await findAnyToast()
        expect(callsOf(stub.calls, 'ChangePassword')).toHaveLength(1)
      })

      // A visitor the guard let through whose identity was never learned (`me` is out of reach, or the session came from a
      // restorer that did not set one): the form works, and leaves the name rule to the service.
      it('works with no identity at all', async () => {
        const stub = stubGraphQL({ ChangePassword: changed(1) })
        await renderRoute('/settings', { session: null }, () => Promise.resolve(true))

        fillPassword({ 'New password': 'My-admin-pass-9', 'Repeat the new password': 'My-admin-pass-9' })
        press(passwordForm(), 'Save new password')

        await findToast('Password changed. Your other session has ended.')
        expect(callsOf(stub.calls, 'ChangePassword')).toHaveLength(1)
      })

      it('says what the form wants of the new password, before anything is typed', async () => {
        stubGraphQL({})
        await renderRoute('/settings')

        expect(
          passwordForm().getByText(
            'At least 12 characters, mixing three of: lower-case letters, upper-case letters, digits and symbols.'
          )
        ).toBeInTheDocument()
        expect(passwordForm().getByLabelText('Current password')).toHaveAttribute('autocomplete', 'current-password')
        expect(passwordForm().getByLabelText('New password')).toHaveAttribute('autocomplete', 'new-password')
        expect(passwordForm().getByLabelText('Repeat the new password')).toHaveAttribute('autocomplete', 'new-password')
      })
    })

    describe('when it works', () => {
      it('sends both passwords to the resource service, signed in, and nothing else', async () => {
        const stub = stubGraphQL({ ChangePassword: changed(2) })
        await renderRoute('/settings')

        fillPassword()
        press(passwordForm(), 'Save new password')
        await findAnyToast()

        expect(stub.calls).toEqual([
          {
            operationName: 'ChangePassword',
            variables: { currentPassword: OLD_PASSWORD, newPassword: NEW_PASSWORD },
            url: ENDPOINT.adminResource,
            method: 'POST',
            authorization: 'Bearer access:tok-1',
            credentials: 'include'
          }
        ])
      })

      it.each([
        [0, 'Password changed. You had no other sessions.'],
        [1, 'Password changed. Your other session has ended.'],
        [3, 'Password changed. Your other 3 sessions have ended.']
      ])('says how many other sessions ended (%i), and keeps this one', async (ended, sentence) => {
        const assign = stubLocationAssign()
        stubGraphQL({ ChangePassword: changed(ended) })
        await renderRoute('/settings')

        fillPassword()
        press(passwordForm(), 'Save new password')

        await findToast(sentence)
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(assign).not.toHaveBeenCalled()
        expect(getAccessToken()).toBe('tok-1')
        expect(getSession()).toEqual({ email: 'admin@example.test' })
      })

      it('empties all three fields, and keeps no password in the page', async () => {
        stubGraphQL({ ChangePassword: changed(0) })
        await renderRoute('/settings')

        fillPassword()
        press(passwordForm(), 'Save new password')
        await findAnyToast()

        expectPasswordFieldsEmpty(passwordForm(), PASSWORD_LABELS)
        expect(document.body.innerHTML).not.toContain(NEW_PASSWORD)
        expect(document.body.innerHTML).not.toContain(OLD_PASSWORD)
        expect(window.localStorage).toHaveLength(0)
        expect(window.sessionStorage).toHaveLength(0)
      })

      it('leaves for the login page, as for any sign-out, when the service ended this session too', async () => {
        const assign = stubLocationAssign()
        stubGraphQL({ ChangePassword: changed(4, true) })
        await renderRoute('/settings')

        fillPassword()
        press(passwordForm(), 'Save new password')

        await waitFor(() => {
          expect(assign).toHaveBeenCalledWith('/login')
        })
        expect(assign).toHaveBeenCalledTimes(1)
        expect(getAccessToken()).toBeNull()
        expect(getSession()).toBeNull()
        expectPasswordFieldsEmpty(passwordForm(), PASSWORD_LABELS)
        expect(shownToasts()).toStrictEqual([])
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })
    })

    describe('when the service refuses', () => {
      it.each([
        [
          'the current password is wrong',
          refusedWithCode('INVALID_PASSWORD', 'Invalid password'),
          'The current password is not correct. Type it again.'
        ],
        [
          'the policy is broken',
          refusedWithCode('WEAK_PASSWORD', 'Password does not meet the policy'),
          'The new password does not meet the password policy. Choose a stronger one.'
        ],
        [
          'the rate limit answers with its code',
          refusedWithCode('RATE_LIMITED', 'Too many requests'),
          'Too many attempts. Try again later.'
        ],
        ['the rate limit answers with its status', refusedBy(429, 'Too Many Requests'), 'Too many attempts. Try again later.'],
        [
          'the service fails',
          refusedWithCode('INTERNAL_SERVER_ERROR', 'Internal server error'),
          'Could not change the password. Try again in a moment.'
        ],
        ['a server error', refusedBy(500, 'Internal Server Error'), 'Could not change the password. Try again in a moment.'],
        ['the service cannot be reached', { networkError: 'offline' }, 'Could not change the password. Try again in a moment.']
      ] satisfies [string, GraphQLReply, string][])(
        'says its own sentence when %s, empties the fields, and keeps the session',
        async (_label, reply, sentence) => {
          const assign = stubLocationAssign()
          stubGraphQL({ ChangePassword: reply })
          await renderRoute('/settings')

          fillPassword()
          press(passwordForm(), 'Save new password')

          await findToast(sentence, 'error')
          const field = (label: string) => passwordForm().getByLabelText(label)
          expect(field('Current password')).toHaveAttribute('aria-invalid', String(sentence.startsWith('The current password')))
          expect(field('New password')).toHaveAttribute('aria-invalid', String(sentence.startsWith('The new password')))
          expectPasswordFieldsEmpty(passwordForm(), PASSWORD_LABELS)
          expect(assign).not.toHaveBeenCalled()
          expect(getAccessToken()).toBe('tok-1')
          expect(getSession()).toEqual({ email: 'admin@example.test' })
        }
      )

      it('does not repeat what the service says', async () => {
        stubGraphQL({ ChangePassword: { errors: [codedError('INVALID_PASSWORD', 'Wrong password for admin@example.test')] } })
        await renderRoute('/settings')

        fillPassword()
        press(passwordForm(), 'Save new password')

        // The toast and the field both say it: neither quotes the service.
        const alerts = await screen.findAllByRole('alert')
        expect(alerts).toHaveLength(2)
        for (const alert of alerts) expect(alert).not.toHaveTextContent('admin@example.test')
      })

      // The old sentence goes the moment the admin tries again, not when the new answer replaces it: a refusal that stays on screen
      // while the retry is in flight reads as the retry's answer.
      it('forgets the last answer as soon as the admin tries again', async () => {
        const { gate, release } = hold()
        stubGraphQL({ ChangePassword: [refusedWithCode('INVALID_PASSWORD', 'Invalid password'), { ...changed(0), gate }] })
        await renderRoute('/settings')
        fillPassword()
        press(passwordForm(), 'Save new password')
        await screen.findAllByRole('alert')

        fillPassword()
        press(passwordForm(), 'Save new password')

        await waitFor(() => {
          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
        expect(shownToasts()).toStrictEqual([])

        release()

        await findToast('Password changed. You had no other sessions.')
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('does not touch the other form', async () => {
        stubGraphQL({ ChangePassword: refusedWithCode('INVALID_PASSWORD', 'Invalid password') })
        await renderRoute('/settings')
        fillEmail()

        fillPassword()
        press(passwordForm(), 'Save new password')
        await screen.findAllByRole('alert')

        expect(emailForm().getByLabelText('New email address')).toHaveValue('new@example.test')
        expect(emailForm().getByLabelText('Current password')).toHaveValue(OLD_PASSWORD)
      })
    })

    it('turns the button off while the call is out, and sends one request however often it is pressed', async () => {
      const stub = stubGraphQL({ ChangePassword: { pending: true } })
      await renderRoute('/settings')
      fillPassword()

      press(passwordForm(), 'Save new password')
      await waitFor(() => {
        expectSaveOff(passwordForm().getByRole('button', { name: 'Save new password' }))
      })
      fireEvent.click(passwordForm().getByRole('button', { name: 'Save new password' }))

      expect(callsOf(stub.calls, 'ChangePassword')).toHaveLength(1)
    })
  })

  describe('changing the email address', () => {
    describe('before anything is sent', () => {
      it('asks for the fields that are empty or wrong, and sends nothing', async () => {
        const stub = stubGraphQL({})
        await renderRoute('/settings')

        fillEmail('not an address', '')
        press(emailForm(), 'Send link')

        expect(await emailForm().findByText('Enter a valid email address.')).toBeInTheDocument()
        expect(emailForm().getByText('Enter your current password.')).toBeInTheDocument()
        expect(stub.calls).toEqual([])
      })

      it('has the fields a password manager and a mail client expect', async () => {
        stubGraphQL({})
        await renderRoute('/settings')

        expect(emailForm().getByLabelText('New email address')).toHaveAttribute('type', 'email')
        expect(emailForm().getByLabelText('New email address')).toHaveAttribute('autocomplete', 'email')
        expect(emailForm().getByLabelText('Current password')).toHaveAttribute('type', 'password')
        expect(emailForm().getByLabelText('Current password')).toHaveAttribute('autocomplete', 'current-password')
      })
    })

    describe('when it works', () => {
      it('sends the address in the form the service keeps, and the password, to the resource service', async () => {
        const stub = stubGraphQL({ RequestEmailChange: requested })
        await renderRoute('/settings')

        fillEmail('  New@Example.TEST ')
        press(emailForm(), 'Send link')
        await findAnyToast()

        expect(stub.calls).toEqual([
          {
            operationName: 'RequestEmailChange',
            variables: { newEmail: 'new@example.test', currentPassword: OLD_PASSWORD },
            url: ENDPOINT.adminResource,
            method: 'POST',
            authorization: 'Bearer access:tok-1',
            credentials: 'include'
          }
        ])
      })

      it('says where to look, and that nothing has changed yet', async () => {
        const assign = stubLocationAssign()
        stubGraphQL({ RequestEmailChange: requested })
        await renderRoute('/settings')

        fillEmail()
        press(emailForm(), 'Send link')

        await findToast(
          'Check new@example.test for a confirmation link. It expires in 24 hours. Your current address stays until you confirm.'
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        // The address changes when the link is opened, not before: this session, and the address in the header, stay.
        expect(assign).not.toHaveBeenCalled()
        expect(getAccessToken()).toBe('tok-1')
        expect(getSession()).toEqual({ email: 'admin@example.test' })
        expect(screen.getByRole('banner')).toHaveTextContent('admin@example.test')
      })

      it('empties the whole form, and keeps no password in the page', async () => {
        stubGraphQL({ RequestEmailChange: requested })
        await renderRoute('/settings')

        fillEmail()
        press(emailForm(), 'Send link')
        await findAnyToast()

        expectPasswordFieldsEmpty(emailForm(), ['New email address', 'Current password'])
        expect(document.body.innerHTML).not.toContain(OLD_PASSWORD)
        expect(window.localStorage).toHaveLength(0)
        expect(window.sessionStorage).toHaveLength(0)
      })
    })

    describe('when the service refuses', () => {
      it.each([
        [
          'the password is wrong',
          refusedWithCode('INVALID_PASSWORD', 'Invalid password'),
          'The current password is not correct. Type it again.'
        ],
        [
          'the address is not one, or is the current one',
          refusedWithCode('BAD_USER_INPUT', 'Invalid input'),
          'Enter a valid email address that is not your current one.'
        ],
        [
          'the server cannot send mail',
          refusedWithCode('MAIL_UNAVAILABLE', 'Email is not available'),
          'Email is not configured on this server. Ask whoever runs it to set it up.'
        ],
        [
          'the mail was refused',
          refusedWithCode('MAIL_FAILED', 'The email could not be sent'),
          'The confirmation email could not be sent. Try again later.'
        ],
        [
          'the rate limit answers with its code',
          refusedWithCode('RATE_LIMITED', 'Too many requests'),
          'Too many attempts. Try again later.'
        ],
        ['the rate limit answers with its status', refusedBy(429, 'Too Many Requests'), 'Too many attempts. Try again later.'],
        ['a server error', refusedBy(500, 'Internal Server Error'), 'Could not start the email change. Try again in a moment.'],
        [
          'the service cannot be reached',
          { networkError: 'offline' },
          'Could not start the email change. Try again in a moment.'
        ]
      ] satisfies [string, GraphQLReply, string][])(
        'says its own sentence when %s, empties the password, keeps the address, and keeps the session',
        async (_label, reply, sentence) => {
          const assign = stubLocationAssign()
          stubGraphQL({ RequestEmailChange: reply })
          await renderRoute('/settings')

          fillEmail()
          press(emailForm(), 'Send link')

          await findToast(sentence, 'error')
          const field = (label: string) => emailForm().getByLabelText(label)
          expect(field('Current password')).toHaveAttribute('aria-invalid', String(sentence.startsWith('The current password')))
          expect(field('New email address')).toHaveAttribute('aria-invalid', String(sentence.startsWith('Enter a valid email')))
          expect(emailForm().getByLabelText('Current password')).toHaveValue('')
          expect(emailForm().getByLabelText('New email address')).toHaveValue('new@example.test')
          expect(assign).not.toHaveBeenCalled()
          expect(getAccessToken()).toBe('tok-1')
          expect(getSession()).toEqual({ email: 'admin@example.test' })
        }
      )

      it('asks for the current password in its own words when pressed again with nothing typed', async () => {
        const { calls } = stubGraphQL({ RequestEmailChange: refusedWithCode('INVALID_PASSWORD', 'Invalid password') })
        await renderRoute('/settings')
        fillEmail()
        press(emailForm(), 'Send link')
        await screen.findAllByRole('alert')

        press(emailForm(), 'Send link')

        expect(await emailForm().findByText('Enter your current password.')).toBeInTheDocument()
        expect(emailForm().queryByText(/Invalid input/u)).not.toBeInTheDocument()
        expect(callsOf(calls, 'RequestEmailChange')).toHaveLength(1)
      })

      it('forgets the last answer as soon as the admin tries again', async () => {
        const { gate, release } = hold()
        stubGraphQL({ RequestEmailChange: [refusedWithCode('INVALID_PASSWORD', 'Invalid password'), { ...requested, gate }] })
        await renderRoute('/settings')
        fillEmail()
        press(emailForm(), 'Send link')
        await screen.findAllByRole('alert')

        fillEmail()
        press(emailForm(), 'Send link')

        await waitFor(() => {
          expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        })
        expect(shownToasts()).toStrictEqual([])

        release()

        await findToast(
          'Check new@example.test for a confirmation link. It expires in 24 hours. Your current address stays until you confirm.'
        )
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      })

      it('does not touch the other form', async () => {
        stubGraphQL({ RequestEmailChange: refusedWithCode('INVALID_PASSWORD', 'Invalid password') })
        await renderRoute('/settings')
        fillPassword()

        fillEmail()
        press(emailForm(), 'Send link')
        await screen.findAllByRole('alert')

        expect(passwordForm().getByLabelText('New password')).toHaveValue(NEW_PASSWORD)
      })
    })

    it('turns the button off while the call is out, and sends one request however often it is pressed', async () => {
      const stub = stubGraphQL({ RequestEmailChange: { pending: true } })
      await renderRoute('/settings')
      fillEmail()

      press(emailForm(), 'Send link')
      await waitFor(() => {
        expect(emailForm().getByRole('button', { name: 'Send link' })).toBeDisabled()
      })
      fireEvent.click(emailForm().getByRole('button', { name: 'Send link' }))

      expect(callsOf(stub.calls, 'RequestEmailChange')).toHaveLength(1)
    })
  })
})

describe('a password change refused after the page was left', () => {
  it('is said in a toast', async () => {
    const { gate, release } = hold()
    stubGraphQL({
      ChangePassword: { ...refusedWithCode('INTERNAL', 'a message of the service'), gate },
      Clients: { pending: true }
    })
    const { router } = await renderRoute('/settings')
    fillPassword()
    press(passwordForm(), 'Save new password')
    await act(() => router.navigate({ to: '/clients' }))

    release()

    expect(await screen.findByText(/^Earlier action not done. /)).toBeInTheDocument()
  })
})

describe('an email change refused after the page was left', () => {
  it('is said in a toast', async () => {
    const { gate, release } = hold()
    stubGraphQL({
      RequestEmailChange: { ...refusedWithCode('INTERNAL', 'a message of the service'), gate },
      Clients: { pending: true }
    })
    const { router } = await renderRoute('/settings')
    fillEmail()
    press(emailForm(), 'Send link')
    await act(() => router.navigate({ to: '/clients' }))

    release()

    expect(await screen.findByText(/^Earlier action not done. /)).toBeInTheDocument()
  })
})

describe('the sections of the settings', () => {
  const tabs = () => within(screen.getByRole('navigation', { name: 'Settings sections' }))
  const tab = (name: string) => tabs().getByRole('link', { name })

  it('are tabs, with the General one open on the settings themselves', async () => {
    stubGraphQL({})
    await renderRoute('/settings')

    expect(
      tabs()
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')])
    ).toEqual([
      ['General', '/settings'],
      ['Registrars', '/settings/registrars'],
      ['Datacenter providers', '/settings/datacenter-providers'],
      ['GPUs', '/settings/gpus']
    ])
    expect(tab('General')).toHaveAttribute('aria-current', 'page')
    expect(tab('Registrars')).not.toHaveAttribute('aria-current')
  })

  it('lead to the registrars, and the sidebar stays on Settings', async () => {
    stubGraphQL({ Registrars: registrarsPage([]) })
    const { router } = await renderRoute('/settings')

    fireEvent.click(tab('Registrars'))

    await screen.findByRole('heading', { level: 1, name: 'Registrars' })
    expect(router.state.location.pathname).toBe('/settings/registrars')
    expect(tab('Registrars')).toHaveAttribute('aria-current', 'page')
    expect(tab('General')).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveClass('font-semibold')
  })

  it('keep a section open on the pages below it', async () => {
    stubGraphQL({})
    await renderRoute('/settings/registrars/new')

    expect(tab('Registrars')).toHaveAttribute('aria-current', 'page')
    expect(tab('General')).not.toHaveAttribute('aria-current')
  })
})

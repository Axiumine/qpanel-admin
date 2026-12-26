import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Provider as UrqlProvider } from 'urql'
import { describe, expect, it } from 'vitest'

import { REVEAL_PASSWORD_REQUIRED } from '@/accounts/messages'
import { setAccessToken } from '@/api/tokenStore'
import { PASSWORD_CONFIRM_WRONG } from '@/auth/accountMessages'
import { PasswordConfirmProvider } from '@/auth/PasswordConfirm'
import { StoredPassword } from '@/components/instances/StoredPassword'
import { ToastProvider } from '@/components/ui/ToastProvider'

import { refusedWithCode, stubGraphQL } from '../../helpers/graphql'
import { FAKE_PASSWORD } from '../../helpers/instances'
import { clientWithSpy } from '../../helpers/render'

/**
 * Phase 21: the service answers `PASSWORD_REQUIRED` to a reveal when the password was not typed in the last ten minutes. The reveal
 * asks for it once, sends `confirmPassword`, and asks again; giving up says why and reveals nothing.
 */
const NEEDED = refusedWithCode('PASSWORD_REQUIRED', 'Password required')
const REVEALED = { data: { revealSecret: FAKE_PASSWORD } }
const CONFIRMED = { data: { confirmPassword: true } }
const ADMIN_PASSWORD = 'the-admins-own-password'

const mount = (withAsking: boolean) => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <UrqlProvider value={client}>
      <ToastProvider>{withAsking ? <PasswordConfirmProvider>{children}</PasswordConfirmProvider> : children}</ToastProvider>
    </UrqlProvider>
  )

  return render(<StoredPassword secretId="sec-1" owner="app" />, { wrapper })
}

const line = () => screen.getByRole('group', { name: 'Password of app' })
const written = () => line().querySelector('span')?.textContent
const show = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Show password of app' }))
}
const typeAndConfirm = async (password: string) => {
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Confirm password' }))
}
const operations = (calls: readonly { operationName: string }[]) => calls.map((call) => call.operationName)

describe('a reveal that has to ask for the password again', () => {
  it('asks, sends the password, asks the service again and shows what it answers', async () => {
    const stub = stubGraphQL({ RevealSecret: [NEEDED, REVEALED], ConfirmPassword: CONFIRMED })

    mount(true)
    show()
    await typeAndConfirm(ADMIN_PASSWORD)

    await waitFor(() => {
      expect(written()).toBe(FAKE_PASSWORD)
    })
    expect(operations(stub.calls)).toEqual(['RevealSecret', 'ConfirmPassword', 'RevealSecret'])
    expect(stub.calls[1]?.variables).toEqual({ password: ADMIN_PASSWORD })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('does not ask when the service does not, and the dialog never opens', async () => {
    const stub = stubGraphQL({ RevealSecret: REVEALED })

    mount(true)
    show()

    await waitFor(() => {
      expect(written()).toBe(FAKE_PASSWORD)
    })
    expect(operations(stub.calls)).toEqual(['RevealSecret'])
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('says why nothing was shown when the admin gives up, and asks the service no more', async () => {
    const stub = stubGraphQL({ RevealSecret: NEEDED, ConfirmPassword: CONFIRMED })

    mount(true)
    show()
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel typing the password' }))

    expect(await screen.findByText(REVEAL_PASSWORD_REQUIRED)).toBeInTheDocument()
    expect(operations(stub.calls)).toEqual(['RevealSecret'])
    expect(document.body.textContent).not.toContain(FAKE_PASSWORD)
  })

  it('stays on the dialog for a wrong password and reveals nothing until a right one', async () => {
    const stub = stubGraphQL({
      RevealSecret: [NEEDED, REVEALED],
      ConfirmPassword: [refusedWithCode('INVALID_PASSWORD', 'Invalid password'), CONFIRMED]
    })

    mount(true)
    show()
    await typeAndConfirm('wrong')

    expect(await screen.findAllByText(PASSWORD_CONFIRM_WRONG)).not.toHaveLength(0)
    // The page behind the dialog is hidden from a screen reader, so the line is not asked for its role: nothing of it shows the password.
    expect(document.body.textContent).not.toContain(FAKE_PASSWORD)
    expect(operations(stub.calls)).toEqual(['RevealSecret', 'ConfirmPassword'])

    await typeAndConfirm(ADMIN_PASSWORD)

    await waitFor(() => {
      expect(written()).toBe(FAKE_PASSWORD)
    })
    expect(operations(stub.calls)).toEqual(['RevealSecret', 'ConfirmPassword', 'ConfirmPassword', 'RevealSecret'])
  })

  it('still says the password is needed when the service wants it again straight after the admin typed it', async () => {
    const stub = stubGraphQL({ RevealSecret: NEEDED, ConfirmPassword: CONFIRMED })

    mount(true)
    show()
    await typeAndConfirm(ADMIN_PASSWORD)

    expect(await screen.findByText(REVEAL_PASSWORD_REQUIRED)).toBeInTheDocument()
    expect(operations(stub.calls)).toEqual(['RevealSecret', 'ConfirmPassword', 'RevealSecret'])
  })

  it('says why, without a dialog, where nothing can ask', async () => {
    const stub = stubGraphQL({ RevealSecret: NEEDED })

    mount(false)
    show()

    expect(await screen.findByText(REVEAL_PASSWORD_REQUIRED)).toBeInTheDocument()
    expect(operations(stub.calls)).toEqual(['RevealSecret'])
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})

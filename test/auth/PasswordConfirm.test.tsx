import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { Provider as UrqlProvider } from 'urql'
import { describe, expect, it } from 'vitest'

import { setAccessToken } from '@/api/tokenStore'
import { PASSWORD_CONFIRM_UNAVAILABLE, PASSWORD_CONFIRM_WRONG } from '@/auth/accountMessages'
import { PasswordConfirmProvider, useAskPassword } from '@/auth/PasswordConfirm'
import { TOO_MANY_ATTEMPTS } from '@/auth/signInMessages'
import { ToastProvider } from '@/components/ui/ToastProvider'

import { refusedBy, refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { clientWithSpy } from '../helpers/render'
import { shownToasts } from '../helpers/toasts'

const SECRET = 'a-password-the-admin-types'

/** A component that asks, and says what the answer was. */
const Asker = () => {
  const ask = useAskPassword()
  const [answer, setAnswer] = useState('not asked')

  return (
    <>
      <button
        type="button"
        onClick={() => {
          void ask().then((confirmed) => {
            setAnswer(confirmed ? 'confirmed' : 'given up')
          })
        }}
      >
        Ask
      </button>
      <p data-testid="answer">{answer}</p>
    </>
  )
}

const mount = (withProvider = true) => {
  setAccessToken('tok-1')
  const { client } = clientWithSpy()

  return render(
    <UrqlProvider value={client}>
      {withProvider ? (
        <PasswordConfirmProvider>
          <Asker />
          <Asker />
        </PasswordConfirmProvider>
      ) : (
        <Asker />
      )}
    </UrqlProvider>,
    { wrapper: ToastProvider }
  )
}

const ask = (index = 0) => {
  fireEvent.click(screen.getAllByRole('button', { name: 'Ask' })[index] as HTMLElement)
}
const answers = () => screen.getAllByTestId('answer').map((element) => element.textContent)
const field = () => screen.getByLabelText('Password')
const type = (value: string) => {
  fireEvent.change(field(), { target: { value } })
}
const confirm = () => screen.getByRole('button', { name: 'Confirm password' })

describe('PasswordConfirm', () => {
  it('asks nobody where there is no provider: the answer is "no" and nothing is shown', async () => {
    mount(false)

    ask()

    await waitFor(() => {
      expect(answers()).toEqual(['given up'])
    })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('shows nothing until somebody asks', () => {
    mount()

    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('asks for the password in a dialog that says why, and sends it to confirmPassword', async () => {
    const stub = stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()

    expect(await screen.findByRole('alertdialog', { name: 'Type your password' })).toBeInTheDocument()
    expect(screen.getByText(/asked again after ten minutes/)).toBeInTheDocument()
    expect(field()).toHaveAttribute('type', 'password')
    expect(field()).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.queryByRole('alert')).toBeNull()

    type(SECRET)
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(answers()).toEqual(['confirmed', 'not asked'])
    })
    expect(stub.calls.map((call) => call.operationName)).toEqual(['ConfirmPassword'])
    expect(stub.calls[0]?.variables).toEqual({ password: SECRET })
    expect(stub.calls[0]?.authorization).toBe('Bearer access:tok-1')
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull()
    })
  })

  it('does not let the button go with nothing typed, and sends nothing for it', async () => {
    const stub = stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')

    expect(confirm()).toBeDisabled()
    type(SECRET)
    expect(confirm()).toBeEnabled()
    type('')
    expect(confirm()).toBeDisabled()
    expect(stub.calls).toEqual([])
  })

  it('says a wrong password is wrong in its own words, empties the field, and stays open for another try', async () => {
    stubGraphQL({
      ConfirmPassword: [refusedWithCode('INVALID_PASSWORD', 'Invalid password'), { data: { confirmPassword: true } }]
    })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type('not-the-password')
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(field()).toBeInvalid()
    })
    expect(field()).toHaveAccessibleDescription(PASSWORD_CONFIRM_WRONG)
    expect(shownToasts()).toStrictEqual([[PASSWORD_CONFIRM_WRONG, 'error']])
    expect(field()).toHaveValue('')
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(answers()).toEqual(['not asked', 'not asked'])

    type(SECRET)
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(answers()).toEqual(['confirmed', 'not asked'])
    })
  })

  it.each([
    ['a rate limit', refusedWithCode('RATE_LIMITED', 'Too many requests'), TOO_MANY_ATTEMPTS],
    ['a limit of the edge', refusedBy(429, 'Too Many Requests'), TOO_MANY_ATTEMPTS],
    ['a fault of the service', refusedWithCode('INTERNAL_SERVER_ERROR', 'Internal server error'), PASSWORD_CONFIRM_UNAVAILABLE]
  ])("says the reason of %s, and not the service's sentence", async (_name, reply, sentence) => {
    stubGraphQL({ ConfirmPassword: reply })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type(SECRET)
    fireEvent.click(confirm())

    // The toast stays within reach of a screen reader under the dialog, and no field is marked: nothing says one was wrong.
    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(field()).toBeValid()
    expect(document.body.textContent).not.toContain('Internal server error')
  })

  it('holds the button while the answer is on its way', async () => {
    stubGraphQL({ ConfirmPassword: { pending: true } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type(SECRET)
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(confirm()).toBeDisabled()
    })
  })

  it('gives up with the cross, and sends nothing', async () => {
    const stub = stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type(SECRET)
    fireEvent.click(screen.getByRole('button', { name: 'Cancel typing the password' }))

    await waitFor(() => {
      expect(answers()).toEqual(['given up', 'not asked'])
    })
    expect(stub.calls).toEqual([])
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('gives up with Escape', async () => {
    stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' })

    await waitFor(() => {
      expect(answers()).toEqual(['given up', 'not asked'])
    })
  })

  it('ignores the other keys', async () => {
    stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'a' })

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(answers()).toEqual(['not asked', 'not asked'])
  })

  it('does not close on a click outside it: a password prompt is not dismissed by accident', async () => {
    stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    fireEvent.pointerDown(document.body)
    fireEvent.click(document.body)

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })

  it('asks once for two askers that arrive together, and answers both', async () => {
    const stub = stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    act(() => {
      ask(0)
      ask(1)
    })
    await screen.findByRole('alertdialog')

    expect(screen.getAllByRole('alertdialog')).toHaveLength(1)

    type(SECRET)
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(answers()).toEqual(['confirmed', 'confirmed'])
    })
    expect(stub.calls).toHaveLength(1)
  })

  it('asks again the next time, after an answer', async () => {
    stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel typing the password' }))
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull()
    })

    ask()

    expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    expect(field()).toHaveValue('')

    type(SECRET)
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(answers()).toEqual(['confirmed', 'not asked'])
    })

    ask(1)
    await screen.findByRole('alertdialog')
    type(SECRET)
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(answers()).toEqual(['confirmed', 'confirmed'])
    })
  })

  it('takes the submit over from the browser, which would reload the page', async () => {
    stubGraphQL({ ConfirmPassword: { data: { confirmPassword: true } } })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type(SECRET)

    // `false` is what dispatching answers when the handler prevented the default.
    expect(fireEvent.submit(field().closest('form') as HTMLFormElement)).toBe(false)

    await waitFor(() => {
      expect(answers()).toEqual(['confirmed', 'not asked'])
    })
  })

  it('takes the refusal of the last try away while the next one is on its way', async () => {
    stubGraphQL({ ConfirmPassword: [refusedWithCode('INVALID_PASSWORD', 'Invalid password'), { pending: true }] })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type('not-the-password')
    fireEvent.click(confirm())
    await screen.findAllByRole('alert')

    type(SECRET)
    expect(field()).toBeValid()
    fireEvent.click(confirm())

    await waitFor(() => {
      expect(screen.queryByRole('alert')).toBeNull()
    })
  })

  it('never writes the password into the page, an attribute or the answer', async () => {
    stubGraphQL({ ConfirmPassword: refusedWithCode('INVALID_PASSWORD', 'Invalid password') })

    mount()
    ask()
    await screen.findByRole('alertdialog')
    type(SECRET)
    fireEvent.click(confirm())
    await screen.findAllByRole('alert')

    const attributes = [...document.querySelectorAll('*')].flatMap((element) =>
      [...element.attributes].map((attribute) => attribute.value)
    )

    expect(document.body.textContent).not.toContain(SECRET)
    expect(attributes.join('\n')).not.toContain(SECRET)
  })
})

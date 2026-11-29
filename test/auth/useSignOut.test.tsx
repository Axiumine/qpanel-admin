import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Provider as UrqlProvider } from 'urql'
import { describe, expect, it, vi } from 'vitest'

import { setAccessToken } from '@/api/tokenStore'
import { setSession } from '@/auth/session'
import { useSignOut } from '@/auth/useSignOut'

import { stubLocationAssign } from '../helpers/location'

const Harness = () => {
  const { pending, signOut, signOutEverywhere } = useSignOut()

  return (
    <div>
      <p>{pending ? 'pending' : 'idle'}</p>
      <button onClick={() => void signOut()}>out</button>
      <button onClick={() => void signOutEverywhere()}>out everywhere</button>
    </div>
  )
}

/** A client whose mutation fails the way nothing in urql should: with a rejected promise, not with a result. */
const throwingClient = () => ({
  mutation: vi.fn(() => ({ toPromise: () => Promise.reject(new Error('the exchange chain blew up')) }))
})

describe('useSignOut', () => {
  it('starts idle', () => {
    render(
      <UrqlProvider value={throwingClient() as never}>
        <Harness />
      </UrqlProvider>
    )

    expect(screen.getByText('idle')).toBeInTheDocument()
  })

  it.each(['out', 'out everywhere'])('leaves the session even when the call rejects (%s)', async (button) => {
    const assign = stubLocationAssign()
    setAccessToken('tok-1')
    setSession({ email: 'admin@example.test' })
    const client = throwingClient()
    render(
      <UrqlProvider value={client as never}>
        <Harness />
      </UrqlProvider>
    )

    fireEvent.click(screen.getByRole('button', { name: button }))

    await waitFor(() => {
      expect(assign).toHaveBeenCalledWith('/login?signout=unconfirmed')
    })
    expect(client.mutation).toHaveBeenCalledTimes(1)
    expect(screen.getByText('pending')).toBeInTheDocument()
  })
})

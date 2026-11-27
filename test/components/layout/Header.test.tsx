import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { setSession } from '@/auth/session'
import { Header } from '@/components/layout/Header'

describe('Header', () => {
  // The logout flow arrives with the auth pages: until a handler is wired the button says so by being disabled.
  it('shows a logout button that is disabled until something is wired to it', () => {
    const { container } = render(<Header />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
    expect(container).toMatchSnapshot()
  })

  it('enables the button and calls the handler it is given', () => {
    const onLogout = vi.fn()
    render(<Header onLogout={onLogout} />)

    const button = screen.getByRole('button', { name: 'Log out' })
    expect(button).toBeEnabled()

    fireEvent.click(button)
    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it('shows who is signed in', () => {
    setSession({ email: 'admin@example.test' })
    const { container } = render(<Header />)

    expect(screen.getByText('admin@example.test')).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('shows no identity when nobody is signed in', () => {
    render(<Header />)

    expect(screen.queryByText(/@/)).not.toBeInTheDocument()
  })
})

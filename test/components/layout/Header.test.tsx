import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { setSession } from '@/auth/session'
import { Header } from '@/components/layout/Header'

describe('Header', () => {
  // The sign-out flow is wired by the shell: until a handler is given the buttons say so by being disabled.
  it('shows both ways out, disabled until something is wired to them', () => {
    const { container } = render(<Header />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sign out everywhere' })).toBeDisabled()
    expect(container).toMatchSnapshot()
  })

  it('enables the buttons and calls the handler of the one pressed, and only that one', () => {
    const onLogout = vi.fn()
    const onLogoutAll = vi.fn()
    render(<Header onLogout={onLogout} onLogoutAll={onLogoutAll} />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Sign out everywhere' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(onLogout).toHaveBeenCalledTimes(1)
    expect(onLogoutAll).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))
    expect(onLogoutAll).toHaveBeenCalledTimes(1)
    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it('enables one button without the other', () => {
    render(<Header onLogout={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Sign out everywhere' })).toBeDisabled()
  })

  it('enables the other one alone too', () => {
    render(<Header onLogoutAll={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sign out everywhere' })).toBeEnabled()
  })

  it('turns both buttons off while a sign-out is under way, handlers or not', () => {
    const onLogout = vi.fn()
    const onLogoutAll = vi.fn()
    render(<Header onLogout={onLogout} onLogoutAll={onLogoutAll} pending />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sign out everywhere' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))
    expect(onLogout).not.toHaveBeenCalled()
    expect(onLogoutAll).not.toHaveBeenCalled()
  })

  it('is not pending unless it is told so', () => {
    render(<Header onLogout={vi.fn()} onLogoutAll={vi.fn()} pending={false} />)

    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
  })

  it('shows who is signed in', () => {
    setSession({ email: 'admin@example.test' })
    const { container } = render(<Header />)

    expect(screen.getByText('admin@example.test')).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('shows no identity when nobody is signed in', () => {
    const { container } = render(<Header />)

    expect(screen.queryByText(/@/)).not.toBeInTheDocument()
    expect(container.querySelectorAll('p')).toHaveLength(1)
  })

  // A restored session is signed in without knowing who as: the line is left out, not filled with a placeholder.
  it('shows no identity after a session restore, which does not know it', () => {
    setSession({ email: null })
    const { container } = render(<Header />)

    expect(container.querySelectorAll('p')).toHaveLength(1)
    expect(screen.getByText('Admin panel')).toBeInTheDocument()
    expect(container).not.toHaveTextContent('null')
  })
})

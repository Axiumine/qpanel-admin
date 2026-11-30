import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { setSession } from '@/auth/session'
import { Header } from '@/components/layout/Header'
import { IconLogOut, IconMonitorX, IconX } from '@/components/ui/icons'

import { expectIconButton, expectOff, expectOn } from '../../helpers/icons'

describe('Header', () => {
  // The sign-out flow is wired by the shell: until a handler is given the buttons say so by being disabled.
  it('shows both ways out, disabled until something is wired to them', () => {
    const { container } = render(<Header />)

    expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
    expectOff(screen.getByRole('button', { name: 'Sign out everywhere' }))
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('button', { name: 'Log out of this session' }), 'Log out of this session', IconLogOut)
    expectIconButton(screen.getByRole('button', { name: 'Sign out everywhere' }), 'Sign out everywhere', IconMonitorX)
  })

  it('shows the way to every session, wired, as the same icon button', () => {
    render(<Header onLogoutAll={vi.fn()} />)

    expectIconButton(screen.getByRole('button', { name: 'Sign out everywhere' }), 'Sign out everywhere', IconMonitorX)
  })

  it('enables the buttons and calls the handler of the one pressed, and only that one', () => {
    const onLogout = vi.fn()
    const onLogoutAll = vi.fn()
    render(<Header onLogout={onLogout} onLogoutAll={onLogoutAll} />)

    expectOn(screen.getByRole('button', { name: 'Log out of this session' }))
    expectOn(screen.getByRole('button', { name: 'Sign out everywhere' }))

    fireEvent.click(screen.getByRole('button', { name: 'Log out of this session' }))
    expect(onLogout).toHaveBeenCalledTimes(1)
    expect(onLogoutAll).not.toHaveBeenCalled()

    // "Sign out everywhere" asks first: the press opens a dialog, and the handler runs when that is confirmed.
    fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))
    expect(onLogoutAll).not.toHaveBeenCalled()

    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Sign out everywhere' }))
    expect(onLogoutAll).toHaveBeenCalledTimes(1)
    expect(onLogout).toHaveBeenCalledTimes(1)
  })

  it('asks before it signs out everywhere, and says what that does', () => {
    const onLogoutAll = vi.fn()
    render(<Header onLogoutAll={onLogoutAll} />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))

    const dialog = screen.getByRole('alertdialog', { name: 'Sign out everywhere?' })
    expect(dialog).toHaveAccessibleDescription('Every session of this account ends, this one included.')
    expectOn(within(dialog).getByRole('button', { name: 'Cancel sign-out' }))
    expectIconButton(within(dialog).getByRole('button', { name: 'Cancel sign-out' }), 'Cancel sign-out', IconX)
    const confirm = within(dialog).getByRole('button', { name: 'Sign out everywhere' })
    expectIconButton(confirm, 'Sign out everywhere', IconMonitorX, 'primary')
    expect(onLogoutAll).not.toHaveBeenCalled()
  })

  it('signs out nowhere when the dialog is cancelled', () => {
    const onLogoutAll = vi.fn()
    render(<Header onLogoutAll={onLogoutAll} />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel sign-out' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(onLogoutAll).not.toHaveBeenCalled()
  })

  it('enables one button without the other', () => {
    render(<Header onLogout={vi.fn()} />)

    expectOn(screen.getByRole('button', { name: 'Log out of this session' }))
    expectOff(screen.getByRole('button', { name: 'Sign out everywhere' }))
  })

  it('enables the other one alone too', () => {
    render(<Header onLogoutAll={vi.fn()} />)

    expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
    expectOn(screen.getByRole('button', { name: 'Sign out everywhere' }))
  })

  it('turns both buttons off while a sign-out is under way, handlers or not', () => {
    const onLogout = vi.fn()
    const onLogoutAll = vi.fn()
    render(<Header onLogout={onLogout} onLogoutAll={onLogoutAll} pending />)

    expectOff(screen.getByRole('button', { name: 'Log out of this session' }))
    expectOff(screen.getByRole('button', { name: 'Sign out everywhere' }))

    fireEvent.click(screen.getByRole('button', { name: 'Log out of this session' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sign out everywhere' }))
    expect(onLogout).not.toHaveBeenCalled()
    expect(onLogoutAll).not.toHaveBeenCalled()
  })

  it('is not pending unless it is told so', () => {
    render(<Header onLogout={vi.fn()} onLogoutAll={vi.fn()} pending={false} />)

    expectOn(screen.getByRole('button', { name: 'Log out of this session' }))
  })

  it('shows who is signed in', () => {
    setSession({ email: 'admin@example.test' })
    const { container } = render(<Header />)

    expect(screen.getByText('admin@example.test')).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  // jsdom lays nothing out, so the classes are what there is to look at: without them the buttons leave a narrow page.
  it('makes room for the buttons on a narrow page: the title goes and a long address is cut short', () => {
    setSession({ email: 'a.very.long.address.of.the.admin@example.test' })
    render(<Header />)

    expect(screen.getByText('Admin panel')).toHaveClass('max-sm:hidden', 'shrink-0')
    expect(screen.getByText('a.very.long.address.of.the.admin@example.test')).toHaveClass('truncate')
    expect(screen.getByText('a.very.long.address.of.the.admin@example.test').parentElement).toHaveClass('min-w-0', 'ml-auto')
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

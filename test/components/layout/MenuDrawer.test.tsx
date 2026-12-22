import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MenuDrawer } from '@/components/layout/SideMenu'
import { IconMenu, IconX } from '@/components/ui/icons'

import { expectIconButton } from '../../helpers/icons'
import { renderInRouter } from '../../helpers/routerOf'

const SECTION_NAMES = [
  'Dashboard',
  'Registrars',
  'Clients',
  'Domains',
  'Datacenters',
  'Instances',
  'SSH identities',
  'Audit log',
  'Settings'
]

const trigger = () => screen.getByRole('button', { name: 'Open menu', hidden: true })
const drawer = () => screen.queryByRole('dialog', { name: 'Menu' })
const open = () => {
  fireEvent.click(trigger())

  return screen.getByRole('dialog', { name: 'Menu' })
}
const escape = () => fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })

/** The drawer as the shell holds it: the path of the page is handed down, and the test moves it. */
const Harness = () => {
  const [pathname, setPathname] = useState('/clients')

  return (
    <>
      {['/clients', '/domains'].map((path) => (
        <button
          key={path}
          type="button"
          onClick={() => {
            setPathname(path)
          }}
        >
          go to {path}
        </button>
      ))}
      <MenuDrawer pathname={pathname} />
    </>
  )
}

const goTo = (path: string) => {
  fireEvent.click(screen.getByText(`go to ${path}`))
}

/** A `matchMedia` whose one query a test widens or narrows: jsdom's own window never changes width. */
const stubWindow = () => {
  // Kept by event type: only what listens for `change` hears of a new width, as in a browser.
  const byType = new Map<string, Set<() => void>>()
  const of = (type: string) => byType.get(type) ?? byType.set(type, new Set()).get(type)!
  const listeners = of('change')
  const media = {
    matches: false,
    addEventListener: (type: string, listener: () => void) => of(type).add(listener),
    removeEventListener: (type: string, listener: () => void) => of(type).delete(listener)
  }
  const matchMedia = vi.fn((_query: string) => media)
  vi.stubGlobal('matchMedia', matchMedia)

  return {
    matchMedia,
    listeners,
    resize: (wide: boolean) => {
      media.matches = wide
      act(() => {
        for (const listener of listeners) listener()
      })
    }
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('MenuDrawer', () => {
  it('is a button, seen only on a narrow window, and no menu until it is pressed', async () => {
    await renderInRouter(<Harness />)

    expectIconButton(trigger(), 'Open menu', IconMenu)
    expect(trigger()).toHaveAttribute('aria-expanded', 'false')
    expect(trigger().parentElement).toHaveClass('md:hidden')
    expect(drawer()).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('opens the sections as a dialog that takes the focus to the first one and hides the page behind', async () => {
    await renderInRouter(<Harness />)

    const dialog = open()

    const menu = within(dialog).getByRole('navigation', { name: 'Main menu' })
    expect(
      within(menu)
        .getAllByRole('link')
        .map((link) => link.textContent)
    ).toEqual(SECTION_NAMES)
    expect(within(menu).getByRole('link', { name: 'Clients' })).toHaveClass('font-semibold')
    expect(within(menu).getByRole('link', { name: 'Dashboard' })).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Open menu' })).not.toBeInTheDocument()
    expect(trigger()).toHaveAttribute('aria-expanded', 'true')
    expectIconButton(within(dialog).getByRole('button', { name: 'Close menu' }), 'Close menu', IconX)
    expect(dialog).toHaveAccessibleName('Menu')
    expect(dialog).not.toHaveAttribute('aria-describedby')
    expect(document.body).toMatchSnapshot()
  })

  it('closes on Escape and gives the focus back to its button', async () => {
    await renderInRouter(<Harness />)
    open()

    escape()

    expect(drawer()).not.toBeInTheDocument()
    await waitFor(() => {
      expect(trigger()).toHaveFocus()
    })
  })

  it('closes on one Escape while the tooltip of its cross is showing', async () => {
    await renderInRouter(<Harness />)
    const cross = within(open()).getByRole('button', { name: 'Close menu' })
    act(() => {
      cross.focus()
    })
    expect(await screen.findByRole('tooltip')).toBeInTheDocument()

    escape()

    expect(drawer()).not.toBeInTheDocument()
  })

  it('stays open on any other key', async () => {
    await renderInRouter(<Harness />)
    open()

    fireEvent.keyDown(document.activeElement as Element, { key: 'a' })

    expect(drawer()).toBeInTheDocument()
  })

  it('closes on its cross', async () => {
    await renderInRouter(<Harness />)

    fireEvent.click(within(open()).getByRole('button', { name: 'Close menu' }))

    expect(drawer()).not.toBeInTheDocument()
  })

  it('closes on the choice of a section, the one it stands on too', async () => {
    await renderInRouter(<Harness />)

    fireEvent.click(within(open()).getByRole('link', { name: 'Clients' }))

    expect(drawer()).not.toBeInTheDocument()
  })

  it('closes when the page changes under it, and stays closed on the way back', async () => {
    await renderInRouter(<Harness />)
    open()

    goTo('/domains')
    expect(drawer()).not.toBeInTheDocument()

    goTo('/clients')
    expect(drawer()).not.toBeInTheDocument()

    expect(open()).toBeInTheDocument()
  })

  it('closes when the window becomes wide enough for the menu beside the page, and only then', async () => {
    const window_ = stubWindow()
    await renderInRouter(<Harness />)
    expect(window_.matchMedia).toHaveBeenCalledWith('(min-width: 48rem)')
    open()

    window_.resize(false)
    expect(drawer()).toBeInTheDocument()

    window_.resize(true)
    expect(drawer()).not.toBeInTheDocument()
  })

  it('stops listening to the window when it goes', async () => {
    const window_ = stubWindow()
    const { unmount } = await renderInRouter(<Harness />)
    expect(window_.listeners.size).toBe(1)

    unmount()

    expect(window_.listeners.size).toBe(0)
  })
})

import { fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthLayout } from '@/components/layout/AuthLayout'
import { MenuDrawer, SideMenu } from '@/components/layout/SideMenu'

import { renderInRouter } from '../../helpers/routerOf'

/** The build's release tag, which each test sets: the real one is read once, from a build's environment. */
const build = vi.hoisted(() => ({ appVersion: '' }))

vi.mock('@/env', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/env')>()

  return {
    ...original,
    env: {
      ...original.env,
      get appVersion() {
        return build.appVersion
      }
    }
  }
})

/** The whole text of the line that names the app, inside `container`. */
const nameLine = (container: HTMLElement) => within(container).getByText('qPanel', { exact: false, selector: 'p' }).textContent

const signInFrame = () =>
  renderInRouter(
    <AuthLayout title="Log in">
      <span>the form</span>
    </AuthLayout>
  )

describe('the installed version beside the name', () => {
  beforeEach(() => {
    build.appVersion = 'v1.2.3'
  })

  it('is in the side menu', async () => {
    await renderInRouter(<SideMenu pathname="/" />)

    expect(nameLine(screen.getByRole('navigation', { name: 'Main menu' }))).toBe('qPanel v1.2.3')
  })

  it('is in the menu of a narrow window', async () => {
    // jsdom has no `matchMedia`, which the drawer asks for the width of the window.
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    await renderInRouter(<MenuDrawer pathname="/" />)
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(nameLine(screen.getByRole('dialog', { name: 'Menu' }))).toBe('qPanel v1.2.3')
  })

  it('is above the title of the sign-in pages', async () => {
    const { container } = await signInFrame()

    expect(nameLine(container)).toBe('qPanel v1.2.3')
  })
})

describe('a build with no version', () => {
  beforeEach(() => {
    build.appVersion = ''
  })

  it('writes the name alone in the menu', async () => {
    await renderInRouter(<SideMenu pathname="/" />)

    expect(nameLine(screen.getByRole('navigation', { name: 'Main menu' }))).toBe('qPanel')
  })

  it('adds nothing to the sign-in pages', async () => {
    await signInFrame()

    expect(screen.queryByText('qPanel', { exact: false })).not.toBeInTheDocument()
  })
})

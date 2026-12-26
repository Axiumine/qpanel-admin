import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { stubGraphQL } from '../../helpers/graphql'
import { expectOn } from '../../helpers/icons'
import { renderRoute } from '../../helpers/render'

describe('AppShell', () => {
  it('frames the page with the sidebar, the header and the main area', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    const { container } = await renderRoute('/')

    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('renders the page inside the main area, and nowhere else', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    await renderRoute('/')

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { name: 'Dashboard' }))
  })

  // Without `relative` a screen reader's hidden text is placed against the document, which then scrolls a second time.
  it('keeps what a page places absolutely inside the area that scrolls', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    await renderRoute('/')

    expect(screen.getByRole('main')).toHaveClass('relative', 'overflow-auto')
  })

  it('shows who is signed in, and both ways out, ready to use', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    await renderRoute('/')

    expect(screen.getByRole('banner')).toHaveTextContent('admin@example.test')
    expectOn(screen.getByRole('button', { name: 'Log out of this session' }))
    expectOn(screen.getByRole('button', { name: 'Sign out everywhere' }))
  })

  it('lights the sidebar section of the path it is rendered at', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    await renderRoute('/')

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveClass('font-semibold')
  })

  it('offers the note of the page in the header', async () => {
    stubGraphQL({ GlobalStats: { pending: true } })
    await renderRoute('/')

    expect(screen.getByRole('banner')).toContainElement(screen.getByRole('button', { name: 'Page note' }))
  })
})

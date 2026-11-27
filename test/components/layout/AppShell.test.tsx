import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { stubGraphQL } from '../../helpers/graphql'
import { renderRoute } from '../../helpers/render'

describe('AppShell', () => {
  it('frames the page with the sidebar, the header and the main area', async () => {
    stubGraphQL({})
    const { container } = await renderRoute('/')

    expect(screen.getByRole('navigation', { name: 'Main menu' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('renders the page inside the main area, and nowhere else', async () => {
    stubGraphQL({})
    await renderRoute('/')

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { name: 'Dashboard' }))
  })

  it('shows who is signed in, and a logout button that is wired to nothing yet', async () => {
    stubGraphQL({})
    await renderRoute('/')

    expect(screen.getByRole('banner')).toHaveTextContent('admin@example.test')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeDisabled()
  })

  it('lights the sidebar section of the path it is rendered at', async () => {
    stubGraphQL({})
    await renderRoute('/')

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveClass('font-semibold')
  })
})

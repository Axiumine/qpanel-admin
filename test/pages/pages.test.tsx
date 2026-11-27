import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'

describe('the pages', () => {
  it('shows the dashboard to a signed-in admin', async () => {
    stubGraphQL({})
    await renderRoute('/')

    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toMatchSnapshot()
  })

  it('shows the login page with no session', async () => {
    stubGraphQL({})
    const { container } = await renderRoute('/login', { token: null, session: null })

    expect(screen.getByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('shows the first-run setup page with no session', async () => {
    stubGraphQL({})
    const { container } = await renderRoute('/setup', { token: null, session: null })

    expect(screen.getByRole('heading', { level: 1, name: 'First-run setup' })).toBeInTheDocument()
    expect(container).toMatchSnapshot()
  })

  it('shows a not-found page, with a way back, for an address no route serves', async () => {
    stubGraphQL({})
    const { container } = await renderRoute('/nowhere/at/all')

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute('href', '/')
    expect(container).toMatchSnapshot()
  })
})

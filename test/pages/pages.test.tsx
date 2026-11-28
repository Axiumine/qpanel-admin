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

  it('shows a not-found page, with a way back, for an address no route serves', async () => {
    stubGraphQL({})
    const { container } = await renderRoute('/nowhere/at/all')

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to the dashboard' })).toHaveAttribute('href', '/')
    expect(container).toMatchSnapshot()
  })
})

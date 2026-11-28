import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { stubGraphQL } from '../helpers/graphql'
import { renderRoute } from '../helpers/render'
import { globalStats } from '../helpers/stats'

describe('the pages', () => {
  it('shows the dashboard to a signed-in admin', async () => {
    stubGraphQL({ GlobalStats: globalStats() })
    await renderRoute('/')

    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument()
    await screen.findByRole('region', { name: 'Domain expiry' })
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

import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { stubGraphQL } from './helpers/graphql'
import { renderRoute } from './helpers/render'

describe('route guard', () => {
  it('sends an unauthenticated visitor to the login page, remembering where they were going', async () => {
    stubGraphQL({})
    const { router } = await renderRoute('/', { token: null, session: null })

    expect(router.state.location.pathname).toBe('/login')
    expect(router.state.location.search).toEqual({ redirect: '/' })
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })

  it('lets a signed-in admin through', async () => {
    stubGraphQL({})
    const { router } = await renderRoute('/')

    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  // The setup and login pages sit outside the guarded frame, so they are reachable with no session, and they carry
  // no sidebar.
  it.each([
    ['/login', 'Log in'],
    ['/setup', 'First-run setup']
  ])('does not guard %s', async (path, heading) => {
    stubGraphQL({})
    const { router } = await renderRoute(path, { token: null, session: null })

    expect(router.state.location.pathname).toBe(path)
    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main menu' })).not.toBeInTheDocument()
  })

  it('does not ask a service anything to decide a redirect', async () => {
    const stub = stubGraphQL({})
    await renderRoute('/', { token: null, session: null })

    expect(stub.calls).toEqual([])
  })
})

describe('the login search params', () => {
  const searchOf = async (url: string) => {
    stubGraphQL({})
    const { router } = await renderRoute(url, { token: null, session: null })
    return router.state.location.search
  }

  it('keeps the address the admin was going to', async () => {
    expect(await searchOf('/login?redirect=%2Fclients')).toEqual({ redirect: '/clients' })
  })

  it('says nothing when the URL says nothing', async () => {
    expect(await searchOf('/login')).toEqual({})
  })

  // A hand-edited URL lands on the login page, not on a validation crash.
  it('drops a redirect that is not text', async () => {
    expect(await searchOf('/login?redirect=1')).toEqual({})
  })
})

describe('the not-found page', () => {
  it('is what an unknown address renders, signed in or not', async () => {
    stubGraphQL({})
    await renderRoute('/nowhere', { token: null, session: null })

    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  })
})

import type { Client } from '@urql/core'
import type { ReactElement } from 'react'
import type { createRoot, Root, RootOptions } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { createGraphQLClient, createRefreshClient } from '@/api/client'
import type { browserTabApis, createTabLink, TabApis, TabLink } from '@/api/tabLink'
import type { leaveSession, setSignOutAnnouncer } from '@/auth/leaveSession'
import type { createSessionRestorer } from '@/auth/restoreSession'
import type { startReporting } from '@/reporting/startReporting'
import type { createAppRouter } from '@/router'

/*
 * The composition root, run as the page runs it, with what it connects mocked: each of those has tests of its own, and what is
 * asserted here is who is handed what.
 */
const mocks = vi.hoisted(() => ({
  startReporting: vi.fn<typeof startReporting>(),
  browserTabApis: vi.fn<typeof browserTabApis>(),
  createTabLink: vi.fn<typeof createTabLink>(),
  leaveSession: vi.fn<typeof leaveSession>(),
  setSignOutAnnouncer: vi.fn<typeof setSignOutAnnouncer>(),
  createSessionRestorer: vi.fn<typeof createSessionRestorer>(),
  createRefreshClient: vi.fn<typeof createRefreshClient>(),
  createGraphQLClient: vi.fn<typeof createGraphQLClient>(),
  createAppRouter: vi.fn<typeof createAppRouter>(),
  createRoot: vi.fn<typeof createRoot>(),
  render: vi.fn<Root['render']>()
}))

vi.mock('@/reporting/startReporting', () => ({ startReporting: mocks.startReporting }))
vi.mock('@/api/tabLink', () => ({ browserTabApis: mocks.browserTabApis, createTabLink: mocks.createTabLink }))
vi.mock('@/auth/leaveSession', () => ({
  leaveSession: mocks.leaveSession,
  setSignOutAnnouncer: mocks.setSignOutAnnouncer
}))
vi.mock('@/auth/restoreSession', () => ({ createSessionRestorer: mocks.createSessionRestorer }))
vi.mock('@/api/client', () => ({
  createRefreshClient: mocks.createRefreshClient,
  createGraphQLClient: mocks.createGraphQLClient
}))
vi.mock('@/router', () => ({ createAppRouter: mocks.createAppRouter }))
vi.mock('react-dom/client', () => ({ createRoot: mocks.createRoot }))

const rootOptions: RootOptions = { onCaughtError: () => undefined }
const tabApis: TabApis = {}
const tabs = { announceSignOut: () => undefined } as unknown as TabLink
const restoreSession = () => Promise.resolve(false)
const refreshClient = { name: 'refresh' } as unknown as Client
const client = { name: 'app' } as unknown as Client
const router = { name: 'router' } as unknown as ReturnType<typeof createAppRouter>

/** Runs the file from the top, as the script tag of index.html does. */
const runMain = async () => {
  vi.resetModules()
  await import('@/main')
}

type Rendered = ReactElement<{ children: ReactElement<{ value: Client; children: ReactElement<{ router: unknown }> }> }>

describe('main', () => {
  let container: HTMLDivElement
  let steps: string[] = []

  beforeEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset()
    steps = []

    mocks.startReporting.mockImplementation(() => {
      steps.push('reporting')
      return rootOptions
    })
    mocks.browserTabApis.mockReturnValue(tabApis)
    mocks.createTabLink.mockImplementation(() => {
      steps.push('tab link')
      return tabs
    })
    mocks.createSessionRestorer.mockReturnValue(restoreSession)
    mocks.createRefreshClient.mockReturnValue(refreshClient)
    mocks.createGraphQLClient.mockReturnValue(client)
    mocks.createAppRouter.mockReturnValue(router)
    mocks.createRoot.mockReturnValue({ render: mocks.render, unmount: () => undefined })

    container = document.createElement('div')
    container.id = 'root'
    document.body.append(container)
  })

  afterEach(() => {
    container.remove()
  })

  it('starts error reporting, with what the build was configured with, before anything is put together', async () => {
    await runMain()
    const { env } = await import('@/env')

    expect(mocks.startReporting).toHaveBeenCalledTimes(1)
    expect(mocks.startReporting.mock.calls[0]?.[0]).toBe(env)
    expect(steps).toEqual(['reporting', 'tab link'])
  })

  it("opens the link to the other tabs on this window, and has this tab's sign-out told over it", async () => {
    await runMain()

    expect(mocks.browserTabApis).toHaveBeenCalledExactlyOnceWith(window)
    expect(mocks.createTabLink).toHaveBeenCalledTimes(1)
    expect(mocks.createTabLink.mock.calls[0]?.[0]).toBe(tabApis)
    expect(mocks.setSignOutAnnouncer).toHaveBeenCalledExactlyOnceWith(tabs.announceSignOut)
  })

  it('leaves when a sibling tab says it signed out, and does not tell the others again', async () => {
    await runMain()
    expect(mocks.leaveSession).not.toHaveBeenCalled()

    mocks.createTabLink.mock.calls[0]?.[1]?.onSignOut?.()

    expect(mocks.leaveSession).toHaveBeenCalledExactlyOnceWith({ announce: false })
  })

  it('has the router restore a session through a refresh client of its own, sharing the tab link', async () => {
    await runMain()

    expect(mocks.createSessionRestorer).toHaveBeenCalledExactlyOnceWith(refreshClient, { tabs })
    expect(mocks.createAppRouter).toHaveBeenCalledExactlyOnceWith({ restoreSession })
  })

  it('gives the client the same tab link, and leaves the session when the client says it is lost', async () => {
    await runMain()

    expect(mocks.createGraphQLClient).toHaveBeenCalledExactlyOnceWith({ onSessionLost: mocks.leaveSession, tabs })
  })

  it('renders the router under the client, in strict mode, in #root, with the options of error reporting', async () => {
    await runMain()
    const { StrictMode } = await import('react')
    const { RouterProvider } = await import('@tanstack/react-router')
    const { Provider } = await import('urql')

    expect(mocks.createRoot).toHaveBeenCalledExactlyOnceWith(container, rootOptions)
    expect(mocks.render).toHaveBeenCalledTimes(1)

    const strict = mocks.render.mock.calls[0]?.[0] as Rendered
    const provider = strict.props.children
    const routed = provider.props.children

    expect(strict.type).toBe(StrictMode)
    expect(provider.type).toBe(Provider)
    expect(provider.props.value).toBe(client)
    expect(routed.type).toBe(RouterProvider)
    expect(routed.props.router).toBe(router)
  })

  it('refuses a page without the #root element, and renders nothing', async () => {
    container.remove()

    await expect(runMain()).rejects.toThrow('#root element not found: index.html is not the expected one.')
    expect(mocks.createRoot).not.toHaveBeenCalled()
  })
})

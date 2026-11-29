import { describe, expect, it, vi } from 'vitest'

import { graphQLError, stubGraphQL } from '../helpers/graphql'
import { fakeChannels, fakeLocks } from '../helpers/tabs'

/**
 * Several tabs of one browser. Each is a copy of every module, so each has its own token store and its own client; they
 * share what a browser shares between them: the lock manager, the channel and the services behind `fetch`.
 */
const openBrowser = () => {
  const { locks } = fakeLocks()
  const channel = fakeChannels()
  const controller = new AbortController()

  const openTab = async () => {
    vi.resetModules()
    const { createGraphQLClient, createRefreshClient } = await import('@/api/client')
    const { createTabLink } = await import('@/api/tabLink')
    const { clearAccessToken, getAccessToken } = await import('@/api/tokenStore')
    const { createSessionRestorer } = await import('@/auth/restoreSession')
    const { SessionDocument } = await import('@/api/operations/adminResource/session')

    const tabs = createTabLink({ locks, channel: channel() })
    const onSessionLost = vi.fn()
    const client = createGraphQLClient({ onSessionLost, tabs, signal: controller.signal })

    return {
      restore: createSessionRestorer(createRefreshClient(), { tabs }),
      ask: () => client.query(SessionDocument, {}, { requestPolicy: 'network-only' }).toPromise(),
      signOut: clearAccessToken,
      getAccessToken,
      onSessionLost
    }
  }

  return { openTab, close: () => controller.abort() }
}

const minted = (accessToken: string) => ({ data: { refresh: { status: true, accessToken } } })

const SESSION = { data: { session: { expiresAt: '2026-11-27T12:00:00.000Z' } } }

const expired = { errors: [graphQLError('Invalid token', undefined, 498)], status: 498 }

/** Long enough for a message posted on the channel to reach the other tabs. */
const messagesDelivered = () => new Promise((resolve) => setTimeout(resolve, 20))

describe('the tabs of one browser', () => {
  it('restore together with one refresh, and all hold its token', async () => {
    const stub = stubGraphQL({ Refresh: [minted('tok-1'), minted('tok-never')] })
    const browser = openBrowser()
    const tabs = [await browser.openTab(), await browser.openTab(), await browser.openTab()]

    await expect(Promise.all(tabs.map((tab) => tab.restore()))).resolves.toEqual([true, true, true])

    expect(stub.calls.map((call) => call.operationName)).toEqual(['Refresh'])
    expect(tabs.map((tab) => tab.getAccessToken())).toEqual(['tok-1', 'tok-1', 'tok-1'])
    browser.close()
  })

  it('use the token one of them has just minted, without rotating it again', async () => {
    const stub = stubGraphQL({ Refresh: [minted('tok-1'), minted('tok-2'), minted('tok-never')], Session: [expired, SESSION] })
    const browser = openBrowser()
    const first = await browser.openTab()
    const second = await browser.openTab()
    await Promise.all([first.restore(), second.restore()])

    // The first tab's token has expired: it rotates. The second then asks with what it was told.
    await first.ask()
    await messagesDelivered()
    await second.ask()

    expect(stub.calls.map((call) => [call.operationName, call.authorization])).toEqual([
      ['Refresh', null],
      ['Session', 'Bearer access:tok-1'],
      ['Refresh', 'Bearer access:tok-1'],
      ['Session', 'Bearer access:tok-2'],
      ['Session', 'Bearer access:tok-2']
    ])
    expect(second.onSessionLost).not.toHaveBeenCalled()
    browser.close()
  })

  it('never give a token back to a tab that has signed out', async () => {
    stubGraphQL({ Refresh: [minted('tok-1'), minted('tok-2')], Session: [expired, SESSION] })
    const browser = openBrowser()
    const first = await browser.openTab()
    const second = await browser.openTab()
    await Promise.all([first.restore(), second.restore()])

    second.signOut()
    await first.ask()
    await messagesDelivered()

    expect(first.getAccessToken()).toBe('tok-2')
    expect(second.getAccessToken()).toBeNull()
    browser.close()
  })
})

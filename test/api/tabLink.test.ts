import { afterEach, describe, expect, it, vi } from 'vitest'

import { browserTabApis, createTabLink, REFRESH_LOCK, SETTLE_MS, TOKEN_CHANNEL } from '@/api/tabLink'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/api/tokenStore'

import { fakeChannels, fakeLocks, sharedToken } from '../helpers/tabs'

/** A tab with a channel of its own: `end.deliver` is a sibling speaking, `end.sent` is what this tab said. */
const tab = () => {
  const end = fakeChannels()()
  return { end, link: createTabLink({ channel: end }) }
}

/** Messages that are not a token a tab would post. */
const NOT_A_TOKEN: readonly (readonly [string, unknown])[] = [
  ['nothing', undefined],
  ['null', null],
  ['a bare string', 'tok-9'],
  ['a number', 9],
  ['no type', { accessToken: 'tok-9' }],
  ['another type', { type: 'signed-out', accessToken: 'tok-9' }],
  ['no token', { type: 'access-token' }],
  ['a number for a token', sharedToken(12_345)],
  ['a list for a token', sharedToken(['tok-9'])],
  ['an empty token', sharedToken('')],
  ['a space before the token', sharedToken(' tok-9')],
  ['a space after the token', sharedToken('tok-9 ')],
  ['a line break in the token', sharedToken('tok\r\n9')],
  ['a token of 129 characters', sharedToken('a'.repeat(129))]
]

describe('createTabLink', () => {
  it('names its one lock and its one channel', () => {
    expect(REFRESH_LOCK).toBe('qpanel:refresh')
    expect(TOKEN_CHANNEL).toBe('qpanel:session')
  })

  describe('exclusively', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('runs the task at once where the browser has no Web Locks', async () => {
      const task = vi.fn(() => Promise.resolve('done'))

      const outcome = createTabLink().exclusively(task)

      expect(task).toHaveBeenCalledTimes(1)
      await expect(outcome).resolves.toBe('done')
    })

    it('runs the task under the lock of the origin, and answers what it answers', async () => {
      const { locks, asked } = fakeLocks()

      await expect(createTabLink({ locks }).exclusively(() => Promise.resolve('done'))).resolves.toBe('done')

      expect(asked).toEqual([REFRESH_LOCK])
    })

    // The tab that held the lock posted its token before it let go: the new holder gives that message time to arrive.
    it('listens for a moment after taking the lock, and only then runs the task', async () => {
      vi.useFakeTimers()
      const task = vi.fn(() => Promise.resolve('done'))

      const outcome = createTabLink({ locks: fakeLocks().locks }).exclusively(task)
      await vi.advanceTimersByTimeAsync(SETTLE_MS - 1)
      expect(task).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(1)

      expect(task).toHaveBeenCalledTimes(1)
      await expect(outcome).resolves.toBe('done')
      expect(SETTLE_MS).toBe(50)
    })

    it('keeps a second task waiting until the first is over', async () => {
      const link = createTabLink({ locks: fakeLocks().locks })
      let endFirst = () => {}
      const second = vi.fn(() => Promise.resolve())
      const first = vi.fn(() => new Promise<void>((resolve) => (endFirst = resolve)))

      const both = Promise.all([link.exclusively(first), link.exclusively(second)])
      await vi.waitFor(() => {
        expect(first).toHaveBeenCalledTimes(1)
      })
      expect(second).not.toHaveBeenCalled()

      endFirst()
      await both

      expect(second).toHaveBeenCalledTimes(1)
    })
  })

  describe('share', () => {
    it('posts the token, and nothing but the token', () => {
      const { end, link } = tab()

      link.share('tok-2')

      expect(end.sent).toEqual([{ type: 'access-token', accessToken: 'tok-2' }])
    })

    it('does nothing where the browser has no channel', () => {
      expect(() => createTabLink().share('tok-2')).not.toThrow()
    })
  })

  describe('a token from a sibling tab', () => {
    it('replaces the one a signed-in tab holds', () => {
      setAccessToken('tok-1')
      const { end } = tab()

      end.deliver(sharedToken('tok-2'))

      expect(getAccessToken()).toBe('tok-2')
    })

    it('is not put in the store of a tab with no token: it is kept for the refresh that is waiting', () => {
      const { end, link } = tab()
      const since = link.watch()

      end.deliver(sharedToken('tok-2'))

      expect(getAccessToken()).toBeNull()
      expect(since()).toBe('tok-2')
    })

    it('is not offered to a refresh that started after it arrived', () => {
      const { end, link } = tab()
      end.deliver(sharedToken('tok-old'))

      const since = link.watch()

      expect(since()).toBeNull()
    })

    it('answers nothing while no sibling has spoken', () => {
      const since = tab().link.watch()

      expect(since()).toBeNull()
    })

    // ⚠️ A sign-out, or a session that ended, is never undone by a message that arrives late.
    it('is ignored by a tab that has dropped its token', () => {
      setAccessToken('tok-1')
      const { end, link } = tab()
      clearAccessToken()
      const since = link.watch()

      end.deliver(sharedToken('tok-2'))

      expect(getAccessToken()).toBeNull()
      expect(since()).toBeNull()
    })

    it('is followed again once that tab holds a token of its own', () => {
      const { end } = tab()
      clearAccessToken()
      setAccessToken('tok-signed-in-again')

      end.deliver(sharedToken('tok-2'))

      expect(getAccessToken()).toBe('tok-2')
    })

    it('may be a single character', () => {
      setAccessToken('tok-1')
      const { end } = tab()

      end.deliver(sharedToken('a'))

      expect(getAccessToken()).toBe('a')
    })

    it('may be as long as 128 characters', () => {
      setAccessToken('tok-1')
      const { end } = tab()

      end.deliver(sharedToken('a'.repeat(128)))

      expect(getAccessToken()).toBe('a'.repeat(128))
    })

    it('may be the uuid the service mints', () => {
      setAccessToken('tok-1')
      const { end } = tab()

      end.deliver(sharedToken('0197f0c2-4b1e-4c55-9a2d-7f0f3d1b6a10'))

      expect(getAccessToken()).toBe('0197f0c2-4b1e-4c55-9a2d-7f0f3d1b6a10')
    })

    it.each(NOT_A_TOKEN)('is refused in a signed-in tab when the message is %s', (_label, data) => {
      setAccessToken('tok-1')
      const { end } = tab()

      end.deliver(data)

      expect(getAccessToken()).toBe('tok-1')
    })

    it.each(NOT_A_TOKEN)('is refused in a waiting tab when the message is %s', (_label, data) => {
      const { end, link } = tab()
      const since = link.watch()

      end.deliver(data)

      expect(since()).toBeNull()
    })
  })
})

describe('browserTabApis', () => {
  it('takes the lock manager and opens the channel the browser offers', () => {
    const { locks } = fakeLocks()
    const opened: string[] = []
    class Channel {
      constructor(name: string) {
        opened.push(name)
      }

      postMessage = () => {}
      addEventListener = () => {}
    }

    const apis = browserTabApis({ navigator: { locks }, BroadcastChannel: Channel })

    expect(apis.locks).toBe(locks)
    expect(apis.channel).toBeInstanceOf(Channel)
    expect(opened).toEqual([TOKEN_CHANNEL])
  })

  it('offers neither in a browser that has neither', () => {
    expect(browserTabApis({ navigator: {} })).toEqual({ locks: undefined, channel: undefined })
  })
})

import type { TabChannel, TabLocks } from '@/api/tabLink'

/**
 * Doubles for what a browser gives the tabs of one origin: jsdom has neither Web Locks nor a channel between pages.
 */

/** A lock manager for every tab that is handed it: one holder of a name at a time, the others served in the order asked. */
export const fakeLocks = () => {
  const queues = new Map<string, Promise<unknown>>()
  const asked: string[] = []

  const locks: TabLocks = {
    request: <T>(name: string, task: () => Promise<T>): Promise<T> => {
      asked.push(name)
      const held = (queues.get(name) ?? Promise.resolve()).then(task)
      queues.set(
        name,
        held.catch(() => undefined)
      )
      return held
    }
  }

  return { locks, asked }
}

export interface FakeChannel extends TabChannel {
  /** Every message this end posted. */
  readonly sent: unknown[]
  /** Hands this end a message, as if another tab had posted it. */
  readonly deliver: (data: unknown) => void
}

/** One channel's ends: what one posts, every other receives on a later turn of the event loop, and never itself. */
export const fakeChannels = () => {
  const ends: FakeChannel[] = []

  return (): FakeChannel => {
    const listeners: Parameters<TabChannel['addEventListener']>[1][] = []
    const sent: unknown[] = []

    const end: FakeChannel = {
      sent,
      deliver: (data) => {
        for (const listener of listeners) listener({ data })
      },
      postMessage: (message) => {
        sent.push(message)
        for (const other of ends) {
          if (other !== end) setTimeout(() => other.deliver(message), 0)
        }
      },
      addEventListener: (type, listener) => {
        // As a real channel would: a listener for another kind of event hears no message.
        if (type === 'message') listeners.push(listener)
      }
    }

    ends.push(end)
    return end
  }
}

/** The message a tab posts for a token it has minted. */
export const sharedToken = (accessToken: unknown) => ({ type: 'access-token', accessToken })

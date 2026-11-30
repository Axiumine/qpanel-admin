import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { COPIED, COPY_UNAVAILABLE, COPYING } from '@/accounts/messages'
import type { CopyText } from '@/lib/useCopyNotice'
import { useCopyNotice } from '@/lib/useCopyNotice'

import { stubClipboard } from '../helpers/clipboard'

/** A `prepare` that answers when the test says so. */
const asked = () => {
  let answer: (text: CopyText) => void = () => undefined
  const prepare = vi.fn(
    () =>
      new Promise<CopyText>((resolve) => {
        answer = resolve
      })
  )

  return { prepare, answer: (text: CopyText) => answer(text) }
}

/** Lets everything that waits for no more than promises and a `FileReader` end. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)))

const mount = () => renderHook(() => useCopyNotice())

describe('useCopyNotice', () => {
  describe('copy', () => {
    it('writes the text and says that it did, or the sentence it was given for that', async () => {
      const clipboard = stubClipboard()
      const { result } = mount()
      expect(result.current.notice).toBeNull()

      await act(() => result.current.copy('one'))
      expect(result.current.notice).toBe(COPIED)

      await act(() => result.current.copy('two', 'Copied, but.'))
      expect(result.current.notice).toBe('Copied, but.')
      expect(clipboard.written).toEqual(['one', 'two'])
    })

    it('says it could not when the clipboard refuses, whatever it was given to say', async () => {
      const clipboard = stubClipboard()
      clipboard.writeText.mockImplementation(() => Promise.reject(new Error('refused')))
      const { result } = mount()

      await act(() => result.current.copy('one', 'Copied, but.'))

      expect(result.current.notice).toBe(COPY_UNAVAILABLE)
    })

    it('says nothing when it ends after another copy was asked for', async () => {
      const clipboard = stubClipboard()
      let end: () => void = () => undefined
      clipboard.writeText.mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            end = resolve
          })
      )
      const { result } = mount()
      const { prepare } = asked()

      act(() => {
        void result.current.copy('one')
      })
      act(() => {
        void result.current.copyWhenReady(prepare)
      })
      await act(async () => {
        end()
        await Promise.resolve()
      })

      expect(result.current.notice).toBe(COPYING)
    })

    it('forgets the sentence on clear, which is one function for the life of the component', async () => {
      stubClipboard()
      const { result } = mount()
      const { clear } = result.current
      await act(() => result.current.copy('one'))

      act(() => {
        result.current.clear()
      })

      expect(result.current.notice).toBeNull()
      expect(result.current.clear).toBe(clear)
    })
  })

  describe.each([
    ['with ClipboardItem', true],
    ['without ClipboardItem', false]
  ])('copyWhenReady %s', (_label, items) => {
    it('says it is copying, then writes the text it was given and says that it did', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()
      const { prepare, answer } = asked()

      act(() => {
        void result.current.copyWhenReady(prepare)
      })

      expect(prepare).toHaveBeenCalledTimes(1)
      // From inside the click, for the browser that takes a write only there.
      expect(clipboard.write).toHaveBeenCalledTimes(items ? 1 : 0)
      expect(result.current.notice).toBe(COPYING)

      answer({ text: 'the text' })
      await settle()

      expect(clipboard.written).toEqual(['the text'])
      expect(result.current.notice).toBe(COPIED)
    })

    it('writes nothing and says why when there is no text', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()

      await act(() => result.current.copyWhenReady(() => Promise.resolve({ problem: 'Not this time.' })))

      expect(clipboard.written).toEqual([])
      expect(result.current.notice).toBe('Not this time.')
    })

    it('says it could not when asking for the text fails', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()

      await act(() => result.current.copyWhenReady(() => Promise.reject(new Error('broken'))))

      expect(clipboard.written).toEqual([])
      expect(result.current.notice).toBe(COPY_UNAVAILABLE)
    })

    it('writes only the text of the last one asked for, and says only how that one went', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()
      const first = asked()
      const second = asked()
      act(() => {
        void result.current.copyWhenReady(first.prepare)
      })
      act(() => {
        void result.current.copyWhenReady(second.prepare)
      })

      second.answer({ text: 'second' })
      await settle()
      first.answer({ text: 'first' })
      await settle()

      expect(clipboard.written).toEqual(['second'])
      expect(result.current.notice).toBe(COPIED)
    })

    it('goes on saying it is copying when an earlier one ends while the last is asked for', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()
      const first = asked()
      const second = asked()
      act(() => {
        void result.current.copyWhenReady(first.prepare)
      })
      act(() => {
        void result.current.copyWhenReady(second.prepare)
      })

      first.answer({ text: 'first' })
      await settle()

      expect(clipboard.written).toEqual([])
      expect(result.current.notice).toBe(COPYING)
    })

    it('writes nothing late over a copy made meanwhile', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()
      const first = asked()
      act(() => {
        void result.current.copyWhenReady(first.prepare)
      })
      await act(() => result.current.copy('now', 'Copied now.'))

      first.answer({ problem: 'Not this time.' })
      await settle()

      expect(clipboard.written).toEqual(['now'])
      expect(result.current.notice).toBe('Copied now.')
    })

    it('writes nothing when the component is gone before the text is ready', async () => {
      const clipboard = stubClipboard({ items })
      const { result, unmount } = mount()
      const first = asked()
      act(() => {
        void result.current.copyWhenReady(first.prepare)
      })

      unmount()
      first.answer({ text: 'late' })
      await settle()

      expect(clipboard.written).toEqual([])
      expect(clipboard.writeText).not.toHaveBeenCalled()
    })
  })

  it('asks for nothing, and says it could not, in a browser with no clipboard', async () => {
    const { result } = mount()
    const { prepare } = asked()

    await act(() => result.current.copyWhenReady(prepare))

    expect(prepare).not.toHaveBeenCalled()
    expect(result.current.notice).toBe(COPY_UNAVAILABLE)
  })
})

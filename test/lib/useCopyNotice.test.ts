import { act, render, renderHook, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { COPIED, COPY_UNAVAILABLE, COPYING } from '@/accounts/messages'
import { ToastProvider } from '@/components/ui/ToastProvider'
import { useToasts } from '@/lib/toasts'
import type { CopyNotice, CopyText } from '@/lib/useCopyNotice'
import { useCopyNotice } from '@/lib/useCopyNotice'

import { stubClipboard } from '../helpers/clipboard'
import { shownToasts } from '../helpers/toasts'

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

const mount = () => renderHook(() => useCopyNotice(), { wrapper: ToastProvider })

/** The hook in a component of its own, which `remove` takes away while the toasts stay. */
const mountRemovable = () => {
  let hook: CopyNotice | undefined
  const Copier = () => {
    hook = useCopyNotice()

    return null
  }
  const view = render(createElement(ToastProvider, null, createElement(Copier)))

  return { copier: () => hook!, remove: () => view.rerender(createElement(ToastProvider, null)) }
}

describe('useCopyNotice', () => {
  describe('copy', () => {
    it('writes the text and says that it did, or the sentence it was given for that', async () => {
      const clipboard = stubClipboard()
      const { result } = mount()
      expect(shownToasts()).toStrictEqual([])

      await act(() => result.current.copy('one'))
      expect(shownToasts()).toStrictEqual([[COPIED, 'notice']])

      await act(() => result.current.copy('two', 'Copied, but.'))
      expect(shownToasts()).toStrictEqual([['Copied, but.', 'notice']])
      expect(clipboard.written).toEqual(['one', 'two'])
    })

    it('says it could not when the clipboard refuses, whatever it was given to say', async () => {
      const clipboard = stubClipboard()
      clipboard.writeText.mockImplementation(() => Promise.reject(new Error('refused')))
      const { result } = mount()

      await act(() => result.current.copy('one', 'Copied, but.'))

      expect(shownToasts()).toStrictEqual([[COPY_UNAVAILABLE, 'error']])
    })

    it('takes the place of any toast about the clipboard, and of no other', async () => {
      stubClipboard()
      const { result } = renderHook(() => ({ ...useCopyNotice(), toasts: useToasts() }), { wrapper: ToastProvider })
      act(() => {
        result.current.toasts.show({ message: 'About something else.' })
        result.current.toasts.show({ message: 'About the clipboard.', channel: 'clipboard' })
      })

      await act(() => result.current.copy('one'))

      expect(shownToasts()).toStrictEqual([
        ['About something else.', 'notice'],
        [COPIED, 'notice']
      ])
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

      expect(shownToasts()).toStrictEqual([[COPYING, 'notice']])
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
      expect(shownToasts()).toStrictEqual([[COPYING, 'notice']])

      answer({ text: 'the text' })

      // Waited for, not timed: the text goes through a Blob, which a busy machine reads late.
      await waitFor(() => expect(shownToasts()).toStrictEqual([[COPIED, 'notice']]))
      expect(clipboard.written).toEqual(['the text'])
    })

    it('writes nothing and says why when there is no text', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()

      await act(() => result.current.copyWhenReady(() => Promise.resolve({ problem: 'Not this time.' })))

      expect(clipboard.written).toEqual([])
      expect(shownToasts()).toStrictEqual([['Not this time.', 'error']])
    })

    it('says it could not when asking for the text fails', async () => {
      const clipboard = stubClipboard({ items })
      const { result } = mount()

      await act(() => result.current.copyWhenReady(() => Promise.reject(new Error('broken'))))

      expect(clipboard.written).toEqual([])
      expect(shownToasts()).toStrictEqual([[COPY_UNAVAILABLE, 'error']])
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
      expect(shownToasts()).toStrictEqual([[COPIED, 'notice']])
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
      expect(shownToasts()).toStrictEqual([[COPYING, 'notice']])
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
      expect(shownToasts()).toStrictEqual([['Copied now.', 'notice']])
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

  describe('when the component goes', () => {
    it('takes away the sentence that it is copying, for nothing will end that copy', async () => {
      stubClipboard()
      const { copier, remove } = mountRemovable()
      act(() => {
        void copier().copyWhenReady(asked().prepare)
      })
      expect(shownToasts()).toStrictEqual([[COPYING, 'notice']])

      remove()

      expect(shownToasts()).toStrictEqual([])
    })

    it('leaves what it said about a copy that ended', async () => {
      stubClipboard()
      const { copier, remove } = mountRemovable()
      await act(() => copier().copyWhenReady(() => Promise.resolve({ text: 'the text' })))

      remove()

      expect(shownToasts()).toStrictEqual([[COPIED, 'notice']])
    })
  })

  it('asks for nothing, and says it could not, in a browser with no clipboard', async () => {
    const { result } = mount()
    const { prepare } = asked()

    await act(() => result.current.copyWhenReady(prepare))

    expect(prepare).not.toHaveBeenCalled()
    expect(shownToasts()).toStrictEqual([[COPY_UNAVAILABLE, 'error']])
  })
})

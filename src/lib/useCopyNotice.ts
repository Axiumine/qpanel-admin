import { useEffect, useRef } from 'react'

import { COPIED, COPY_UNAVAILABLE, COPYING } from '@/accounts/messages'
import { writeWhenReady } from '@/lib/clipboard'
import type { ToastContent } from '@/lib/toasts'
import { useToasts } from '@/lib/toasts'

/** The channel of the toasts that speak of the clipboard: there is one clipboard, and one such toast at a time. */
export const COPY_CHANNEL = 'clipboard'

/** A text to copy that had to be asked for, or the fixed sentence for why there is none. */
export type CopyText = { readonly text: string } | { readonly problem: string }

export interface CopyNotice {
  /** Puts a text on the clipboard, and says `done` or that it could not. */
  readonly copy: (text: string, done?: string) => Promise<void>
  /**
   * Puts on the clipboard a text that `prepare` has to ask for, and says `done` or why it could not. Call it from inside the click.
   * Nothing is asked for in a browser with no clipboard, and nothing is written if another copy was asked for, or the component went,
   * before the text was ready.
   */
  readonly copyWhenReady: (prepare: () => Promise<CopyText>, done?: string) => Promise<void>
}

/**
 * Copying to the clipboard, and the toast that says how it went. The text is never kept and never in a toast. The last copy asked for
 * is the one that counts: an earlier one that ends late neither writes (`copyWhenReady`) nor says anything.
 */
export const useCopyNotice = (): CopyNotice => {
  const toasts = useToasts()
  const latest = useRef<symbol | null>(null)
  /** The last "Copying…" toast; 0, which no toast is, before the first. */
  const waiting = useRef(0)

  useEffect(
    () => () => {
      latest.current = null
      // A copy cut short will say nothing, so its "Copying…" goes too. A toast that has been replaced is not there to take.
      toasts.dismiss(waiting.current)
    },
    // Stryker disable next-line ArrayDeclaration: equivalent, the provider's functions never change: the effect runs once either way
    [toasts]
  )

  /** Starts a copy, and answers whether it is still the one that counts. */
  const start = (): (() => boolean) => {
    const mine = Symbol()
    latest.current = mine

    return () => latest.current === mine
  }

  const say = (content: Omit<ToastContent, 'channel'>) => toasts.show({ ...content, channel: COPY_CHANNEL })

  const copy = async (text: string, done: string = COPIED) => {
    const counts = start()
    let said: ToastContent = { message: done }

    try {
      await navigator.clipboard.writeText(text)
    } catch {
      said = { message: COPY_UNAVAILABLE, tone: 'error' }
    }

    if (counts()) say(said)
  }

  const copyWhenReady = async (prepare: () => Promise<CopyText>, done: string = COPIED) => {
    const counts = start()

    // Looked at before `prepare`, which may be a reveal: nothing is revealed that could not be copied.
    if (navigator.clipboard === undefined) {
      say({ message: COPY_UNAVAILABLE, tone: 'error' })
      return
    }

    waiting.current = say({ message: COPYING })

    let said: ToastContent = { message: done }
    let refusal = COPY_UNAVAILABLE
    const text = prepare().then((prepared) => {
      if (!counts()) throw new Error()

      if ('problem' in prepared) {
        refusal = prepared.problem
        throw new Error()
      }

      return prepared.text
    })

    try {
      await writeWhenReady(text)
    } catch {
      said = { message: refusal, tone: 'error' }
    }

    if (counts()) say(said)
  }

  return { copy, copyWhenReady }
}

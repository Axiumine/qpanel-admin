import { useEffect, useRef, useState } from 'react'

import { COPIED, COPY_UNAVAILABLE, COPYING } from '@/accounts/messages'
import { writeWhenReady } from '@/lib/clipboard'

/** A text to copy that had to be asked for, or the fixed sentence for why there is none. */
export type CopyText = { readonly text: string } | { readonly problem: string }

export interface CopyNotice {
  /** What the last copy said (`Copied.` or why it could not), or `null` before the first and after `clear`. */
  readonly notice: string | null
  /** Puts a text on the clipboard, and says `done` or that it could not. */
  readonly copy: (text: string, done?: string) => Promise<void>
  /**
   * Puts on the clipboard a text that `prepare` has to ask for. Call it from inside the click. Nothing is asked for in a browser with no
   * clipboard, and nothing is written if another copy was asked for, or the component went, before the text was ready.
   */
  readonly copyWhenReady: (prepare: () => Promise<CopyText>) => Promise<void>
  readonly clear: () => void
}

/**
 * Copying to the clipboard, and the one sentence that says how it went. The text is never kept: only the sentence is. The last copy
 * asked for is the one that counts: an earlier one that ends late neither writes (`copyWhenReady`) nor says anything.
 */
export const useCopyNotice = (): CopyNotice => {
  const [notice, setNotice] = useState<string | null>(null)
  const latest = useRef<symbol | null>(null)

  useEffect(
    () => () => {
      latest.current = null
    },
    // Stryker disable next-line ArrayDeclaration: equivalent, a list holding one constant never changes either: the effect runs once
    []
  )

  /** Starts a copy, and answers whether it is still the one that counts. */
  const start = (): (() => boolean) => {
    const mine = Symbol()
    latest.current = mine

    return () => latest.current === mine
  }

  const copy = async (text: string, done: string = COPIED) => {
    const counts = start()
    let said = done

    try {
      await navigator.clipboard.writeText(text)
    } catch {
      said = COPY_UNAVAILABLE
    }

    if (counts()) setNotice(said)
  }

  const copyWhenReady = async (prepare: () => Promise<CopyText>) => {
    const counts = start()

    // Looked at before `prepare`, which may be a reveal: nothing is revealed that could not be copied.
    if (navigator.clipboard === undefined) {
      setNotice(COPY_UNAVAILABLE)
      return
    }

    setNotice(COPYING)

    let said = COPIED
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
      said = refusal
    }

    if (counts()) setNotice(said)
  }

  // Made once, because the hide timer of `useSecretReveal` depends on it: a new function each render would restart the 30 seconds.
  const [clear] = useState(() => () => {
    setNotice(null)
  })

  return { notice, copy, copyWhenReady, clear }
}

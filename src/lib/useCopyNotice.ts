import { useCallback, useState } from 'react'

import { COPIED, COPY_UNAVAILABLE } from '@/accounts/messages'

export interface CopyNotice {
  /** What the last copy said (`Copied.` or why it could not), or `null` before the first and after `clear`. */
  readonly notice: string | null
  /** Puts a text on the clipboard and says whether it could. */
  readonly copy: (text: string) => Promise<void>
  readonly clear: () => void
}

/** Copying to the clipboard, and the one sentence that says how it went. The text is never kept: only the sentence is. */
export const useCopyNotice = (): CopyNotice => {
  const [notice, setNotice] = useState<string | null>(null)

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(COPIED)
    } catch {
      setNotice(COPY_UNAVAILABLE)
    }
  }

  // Stable, because the hide timer of `useSecretReveal` depends on it: a new function each render would restart the 30 seconds.
  const clear = useCallback(() => {
    setNotice(null)
  }, [])

  return { notice, copy, clear }
}

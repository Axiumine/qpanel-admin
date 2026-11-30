import { useEffect, useState } from 'react'
import { useClient } from 'urql'

import { revealFailure } from '@/accounts/messages'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { RevealSecretDocument } from '@/api/operations/adminResource/revealSecret'
import { useCopyNotice } from '@/lib/useCopyNotice'

/** How long a revealed password stays on the screen. */
export const REVEAL_VISIBLE_MS = 30_000

/** The plaintext of one `revealSecret`, or the fixed sentence for why there is none. */
export type SecretAnswer = { readonly value: string } | { readonly problem: string }

export interface SecretReveal {
  /** The plaintext, while it is shown: `null` before the reveal, after "Hide", after 30 seconds and when the component is gone. */
  readonly revealed: string | null
  /** A reveal is in flight. */
  readonly pending: boolean
  /** The fixed sentence for why the last reveal failed, or `null`. */
  readonly problem: string | null
  /** What the last copy said (`Copied.` or why it could not), or `null`; it goes with the revealed value. */
  readonly notice: string | null
  readonly reveal: () => Promise<void>
  /** The plaintext for one use that does not show it: the caller keeps it no longer than that use, and this hook not at all. */
  readonly read: () => Promise<SecretAnswer>
  readonly hide: () => void
  /** Puts a text on the clipboard and says whether it could. */
  readonly copy: (text: string) => Promise<void>
}

/**
 * The reveal of one stored secret (`revealSecret`), for whatever shows it. ⚠️ This is the one hook in the app that holds a plaintext
 * secret, and it holds it as little as it can:
 *
 * - the answer is read from `client.mutation(...).toPromise()`, never `useMutation` (whose result lives in a hook) and never a query, and
 *   a mutation is not cached by urql's document cache, so it leaves no entry behind;
 * - the value lives in this state only: it goes with the component when the page changes, when the account is opened for editing, and
 *   after 30 seconds, and it is never in a log, an error, a URL or an attribute;
 * - a failure says one fixed sentence (`revealFailure`), never the service's text.
 *
 * Every successful reveal is written to the audit trail by the service, and is rate-limited there.
 */
export const useSecretReveal = (secretId: string): SecretReveal => {
  const client = useClient()
  const [revealed, setRevealed] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const { notice, copy, clear } = useCopyNotice()

  // The hide timer belongs to the value it was started for: a cleanup clears it when the value goes, and on unmount.
  useEffect(() => {
    if (revealed === null) return undefined

    const timer = setTimeout(() => {
      setRevealed(null)
      clear()
    }, REVEAL_VISIBLE_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [revealed, clear])

  const read = async (): Promise<SecretAnswer> => {
    const result = await client.mutation(RevealSecretDocument, { id: secretId }, CTX_ADMIN_RESOURCE).toPromise()
    const value = result.data?.revealSecret

    return value === undefined ? { problem: revealFailure(result.error) } : { value }
  }

  const reveal = async () => {
    setPending(true)
    setProblem(null)

    const answer = await read()

    setPending(false)

    if ('problem' in answer) {
      setProblem(answer.problem)
      return
    }

    setRevealed(answer.value)
  }

  const hide = () => {
    setRevealed(null)
    clear()
  }

  return { revealed, pending, problem, notice, reveal, read, hide, copy }
}

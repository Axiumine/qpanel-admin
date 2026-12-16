import { useEffect, useState } from 'react'
import { useClient } from 'urql'

import { revealFailure } from '@/accounts/messages'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { RevealSecretDocument } from '@/api/operations/adminResource/revealSecret'
import { useAskPassword } from '@/auth/PasswordConfirm'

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
  readonly reveal: () => Promise<void>
  /** The plaintext for one use that does not show it: the caller keeps it no longer than that use, and this hook not at all. */
  readonly read: () => Promise<SecretAnswer>
  readonly hide: () => void
}

/**
 * The reveal of one stored secret (`revealSecret`), for whatever shows it. ⚠️ This is the one hook in the app that holds a plaintext
 * secret, and it holds it as little as it can:
 *
 * - the answer is read from `client.mutation(...).toPromise()`, never `useMutation` (whose result lives in a hook) and never a query, and
 *   a mutation is not cached by urql's document cache, so it leaves no entry behind;
 * - the value lives in this state only: it goes with the component when the page changes, when the account is opened for editing, and
 *   after 30 seconds, and it is never in a log, an error, a URL or an attribute;
 * - when the service answers that the password was not typed lately (`PASSWORD_REQUIRED`), the admin is asked for it once
 *   (`PasswordConfirm`) and the reveal is sent once more; giving up says why, in one sentence, and reveals nothing;
 * - a failure says one fixed sentence (`revealFailure`, or what `failureOf` answers for another kind of secret), never the
 *   service's text.
 *
 * Every successful reveal is written to the audit trail by the service, and is rate-limited there.
 */
export const useSecretReveal = (secretId: string, failureOf: typeof revealFailure = revealFailure): SecretReveal => {
  const client = useClient()
  const askPassword = useAskPassword()
  const [revealed, setRevealed] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  // The hide timer belongs to the value it was started for: a cleanup clears it when the value goes, and on unmount.
  useEffect(() => {
    if (revealed === null) return undefined

    const timer = setTimeout(() => {
      setRevealed(null)
    }, REVEAL_VISIBLE_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [revealed])

  const read = async (): Promise<SecretAnswer> => {
    const attempt = () => client.mutation(RevealSecretDocument, { id: secretId }, CTX_ADMIN_RESOURCE).toPromise()
    let result = await attempt()

    // The service wants the password typed again (it was not typed in the last ten minutes): one question, and one more try.
    if (codeOf(result.error) === ERROR_CODE.passwordRequired && (await askPassword())) result = await attempt()

    const value = result.data?.revealSecret

    return value === undefined ? { problem: failureOf(result.error) } : { value }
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
  }

  return { revealed, pending, problem, reveal, read, hide }
}

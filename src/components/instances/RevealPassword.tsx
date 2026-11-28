import { useEffect, useState } from 'react'
import { useClient } from 'urql'

import { COPY_UNAVAILABLE, revealFailure } from '@/accounts/messages'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { RevealSecretDocument } from '@/api/operations/adminResource/revealSecret'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/FormError'

/** How long a revealed password stays on the screen. */
export const REVEAL_VISIBLE_MS = 30_000

interface RevealPasswordProps {
  /** The `secretId` of the account: what `revealSecret` takes. */
  secretId: string
  /** The account's username, which names the buttons for a screen reader. */
  username: string
}

/**
 * Shows an account's stored password on request (`revealSecret`). ⚠️ This is the one place in the app that holds a plaintext secret, and
 * it holds it as little as it can:
 *
 * - the answer is read from `client.mutation(...).toPromise()`, never `useMutation` (whose result lives in a hook) and never a query, and
 *   a mutation is not cached by urql's document cache, so it leaves no entry behind;
 * - the value lives in this component's state only: it goes with the component when the page changes, when the account is opened for
 *   editing, and after 30 seconds, and it is never in a log, an error, a URL or an attribute;
 * - a failure says one fixed sentence (`revealFailure`), never the service's text.
 *
 * Every successful reveal is written to the audit trail by the service, and is rate-limited there.
 */
export const RevealPassword = ({ secretId, username }: RevealPasswordProps) => {
  const client = useClient()
  const [revealed, setRevealed] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  // The hide timer belongs to the value it was started for: a cleanup clears it when the value goes, and on unmount.
  useEffect(() => {
    if (revealed === null) return undefined

    const timer = setTimeout(() => {
      setRevealed(null)
      setCopied(null)
    }, REVEAL_VISIBLE_MS)

    return () => {
      clearTimeout(timer)
    }
  }, [revealed])

  const reveal = async () => {
    setPending(true)
    setProblem(null)

    const result = await client.mutation(RevealSecretDocument, { id: secretId }, CTX_ADMIN_RESOURCE).toPromise()

    setPending(false)

    const value = result.data?.revealSecret

    if (value === undefined) {
      setProblem(revealFailure(result.error))
      return
    }

    setRevealed(value)
  }

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied('Copied.')
    } catch {
      setCopied(COPY_UNAVAILABLE)
    }
  }

  const hide = () => {
    setRevealed(null)
    setCopied(null)
  }

  return (
    <div className="flex flex-col gap-2">
      {revealed === null ? (
        <div>
          <Button variant="ghost" aria-label={`Reveal password of ${username}`} disabled={pending} onClick={() => void reveal()}>
            Reveal
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-box border border-line bg-canvas px-2 py-1 text-sm break-all whitespace-pre-wrap">
            {revealed}
          </code>
          <Button variant="ghost" aria-label={`Copy password of ${username}`} onClick={() => void copy(revealed)}>
            Copy
          </Button>
          <Button variant="ghost" aria-label={`Hide password of ${username}`} onClick={hide}>
            Hide
          </Button>
          <span className="text-xs text-ink-muted">Hidden again after {String(REVEAL_VISIBLE_MS / 1000)} seconds.</span>
        </div>
      )}
      {copied === null ? null : (
        <p role="status" className="text-xs text-ink-muted">
          {copied}
        </p>
      )}
      {problem === null ? null : <FormError message={problem} />}
    </div>
  )
}

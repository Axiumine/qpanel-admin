import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/FormError'

interface RevealPasswordProps {
  /** The `secretId` of the account or the user: what `revealSecret` takes. */
  secretId: string
  /** The username, which names the buttons for a screen reader. */
  username: string
}

/**
 * Shows a stored password on request (`revealSecret`), as text, with Copy and Hide. The value, its 30-second timer and everything that
 * keeps it from leaking are `useSecretReveal`'s.
 */
export const RevealPassword = ({ secretId, username }: RevealPasswordProps) => {
  const { revealed, pending, problem, notice, reveal, hide, copy } = useSecretReveal(secretId)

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
      {notice === null ? null : (
        <p role="status" className="text-xs text-ink-muted">
          {notice}
        </p>
      )}
      {problem === null ? null : <FormError message={problem} />}
    </div>
  )
}

import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'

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
          <IconButton
            label={`Reveal password of ${username}`}
            tooltip="Reveal password"
            disabled={pending}
            onClick={() => void reveal()}
          >
            <IconEye />
          </IconButton>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-box border border-line bg-canvas px-2 py-1 text-sm break-all whitespace-pre-wrap">
            {revealed}
          </code>
          <IconButton label={`Copy password of ${username}`} tooltip="Copy password" onClick={() => void copy(revealed)}>
            <IconCopy />
          </IconButton>
          <IconButton label={`Hide password of ${username}`} tooltip="Hide password" onClick={hide}>
            <IconEyeOff />
          </IconButton>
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

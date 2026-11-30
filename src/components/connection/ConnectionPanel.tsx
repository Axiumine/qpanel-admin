import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { ConnectionOutputs } from '@/components/connection/ConnectionOutputs'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconEye, IconEyeOff } from '@/components/ui/icons'
import type { ConnectionDescription, ConnectionSource } from '@/connection/describe'
import { describeConnection } from '@/connection/describe'

export const NO_PASSWORD_NOTE = 'No password is stored: the outputs carry a placeholder where it goes.'
export const MASKED_NOTE = 'The password is masked in the outputs. Reveal it to put it in them.'
export const REVEALED_NOTE = `The password is in the outputs, and is hidden again after ${String(REVEAL_VISIBLE_MS / 1000)} seconds.`

interface RevealableProps {
  /** What `revealSecret` takes. */
  secretId: string
  username: string
  description: ConnectionDescription
}

/** The outputs of a credential with a stored password: masked until "Reveal", rebuilt with the password while it is shown. */
const RevealableConnection = ({ secretId, username, description }: RevealableProps) => {
  const { revealed, pending, problem, reveal, read, hide } = useSecretReveal(secretId)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {revealed === null ? (
          <IconButton
            label={`Reveal password in the connection of ${username}`}
            tooltip="Reveal password"
            disabled={pending}
            onClick={() => void reveal()}
          >
            <IconEye />
          </IconButton>
        ) : (
          <IconButton label={`Hide password from the connection of ${username}`} tooltip="Hide password" onClick={hide}>
            <IconEyeOff />
          </IconButton>
        )}
        <span className="text-xs text-ink-muted">{revealed === null ? MASKED_NOTE : REVEALED_NOTE}</span>
      </div>
      {problem === null ? null : <FormError message={problem} />}
      <ConnectionOutputs description={description} password={revealed} readPassword={read} />
    </div>
  )
}

/**
 * The connection panel of one credential (a management account or an application database user): every output of
 * `buildConnectionOutputs`, masked by default. ⚠️ The password is `useSecretReveal`'s: component state only, rebuilt into the outputs
 * while it shows, gone after 30 seconds, on "Hide" and when the panel is closed, and never in the urql cache, a log, an error or a URL.
 * Copying an output that carries it while it is not shown asks for it once more, for the clipboard alone (`ConnectionOutputs`).
 */
export const ConnectionPanel = ({ source }: { source: ConnectionSource }) => {
  const description = describeConnection(source)

  if (source.secretId === null) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-xs text-ink-muted">{NO_PASSWORD_NOTE}</p>
        <ConnectionOutputs description={description} password={null} readPassword={null} />
      </div>
    )
  }

  return <RevealableConnection secretId={source.secretId} username={source.user.username} description={description} />
}

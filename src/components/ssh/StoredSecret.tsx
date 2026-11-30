import { MASK } from '@thedoctorweb_agency/qpanel-common/connection/types'
import { useId } from 'react'

import { nothingCopied } from '@/accounts/messages'
import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'
import { useCopyNotice } from '@/lib/useCopyNotice'
import { sshRevealFailure } from '@/ssh/messages'

export interface StoredSecretProps {
  /** The id `revealSecret` takes. */
  secretId: string
  /** What the secret is, in lower case ("private key"): it names the line and its buttons. */
  noun: string
  /** Whose it is. */
  owner: string
}

const Stored = ({ secretId, noun, owner }: StoredSecretProps) => {
  const { revealed, pending, problem, reveal, read, hide } = useSecretReveal(secretId, sshRevealFailure)
  const { copy, copyWhenReady } = useCopyNotice()
  const hidden = revealed === null
  const hintId = useId()
  const title = `${noun.charAt(0).toUpperCase()}${noun.slice(1)}`
  const copied = `${title} copied.`
  const hint = `Hidden again after ${String(REVEAL_VISIBLE_MS / 1000)} seconds.`

  // As a stored password (`StoredPassword`): what is shown is copied as it is; a masked secret is asked for, goes to the clipboard and is
  // kept nowhere, and the line stays masked.
  const copySecret = () => {
    if (revealed !== null) return copy(revealed, copied)

    return copyWhenReady(async () => {
      const answer = await read()

      return 'problem' in answer ? { problem: nothingCopied(answer.problem) } : { text: answer.value }
    }, copied)
  }

  return (
    <div className="flex flex-col gap-1">
      <div role="group" aria-label={`${title} of ${owner}`} aria-describedby={hidden ? undefined : hintId}>
        {/* The name is above, so that a long value has the whole width on a narrow screen. */}
        <span className="text-xs text-ink-muted">{title}</span>
        <div className="flex items-start gap-1">
          {/* ⚠️ The secret is a text of the page here and nowhere else: never in an attribute. A private key keeps its lines. */}
          <span
            translate="no"
            title={hidden ? undefined : hint}
            className="mr-1 max-w-xl min-w-0 py-2 font-mono text-sm break-all whitespace-pre-wrap"
          >
            {revealed ?? MASK}
          </span>
          <IconButton
            variant="bare"
            label={`${hidden ? 'Show' : 'Hide'} ${noun} of ${owner}`}
            tooltip={`${hidden ? 'Show' : 'Hide'} ${noun}`}
            disabled={pending}
            onClick={() => {
              if (hidden) void reveal()
              else hide()
            }}
          >
            {hidden ? <IconEye /> : <IconEyeOff />}
          </IconButton>
          <IconButton
            variant="bare"
            label={`Copy ${noun} of ${owner}`}
            tooltip={`Copy ${noun}`}
            onClick={() => void copySecret()}
          >
            <IconCopy />
          </IconButton>
        </div>
      </div>
      {/* Said to a screen reader, and by the text's own tooltip, as a stored password says it. */}
      {hidden ? null : (
        <p id={hintId} className="sr-only">
          {hint}
        </p>
      )}
      {problem === null ? null : <FormError message={problem} />}
    </div>
  )
}

/**
 * A stored secret of SSH access (a one-time code secret, a private key, a passphrase, a PIN): masked text with an eye that reveals it
 * (`revealSecret`) and hides it, and a button that copies it, revealed or not.
 */
export const StoredSecret = (props: StoredSecretProps) => (
  // Another secret is another line: nothing revealed of the one before stays in it.
  <Stored key={props.secretId} {...props} />
)

import type { NodeChoice } from '@axiumine/qpanel-common/connection/types'
import type { ReactNode } from 'react'
import { useState } from 'react'

import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { ConnectionOutputs } from '@/components/connection/ConnectionOutputs'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconEye, IconEyeOff } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import type { ConnectionDescription, ConnectionSource } from '@/connection/describe'
import { describeConnection, hasNodeChoice } from '@/connection/describe'

export const NO_PASSWORD_NOTE = 'No password is stored: the outputs carry a placeholder where it goes.'
export const MASKED_NOTE = 'The password is masked in the outputs. Reveal it to put it in them.'
export const NODE_CHOICE_HINT = 'By role puts the node that takes writes first, and never names a witness or an arbiter.'
export const REVEALED_NOTE = `The password is in the outputs, and is hidden again after ${String(REVEAL_VISIBLE_MS / 1000)} seconds.`

interface RevealableProps {
  /** What `revealSecret` takes. */
  secretId: string
  username: string
  description: ConnectionDescription
  /** The choice of a node, where the instance has one to make. */
  children: ReactNode
}

/** The outputs of a credential with a stored password: masked until "Reveal", rebuilt with the password while it is shown. */
const RevealableConnection = ({ secretId, username, description, children }: RevealableProps) => {
  const { revealed, pending, problem, reveal, read, hide } = useSecretReveal(secretId)

  return (
    <div className="flex flex-col gap-3">
      {children}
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
 * `buildConnectionOutputs`, masked by default. Where the instance has more than one node to reach, the outputs name the first one, as
 * listed, or the nodes by their role; the choice is this panel's own, gone with it. ⚠️ The password is `useSecretReveal`'s: component
 * state only, rebuilt into the outputs while it shows, gone after 30 seconds, on "Hide" and when the panel is closed, and never in the
 * urql cache, a log, an error or a URL. Copying an output that carries it while it is not shown asks for it once more, for the
 * clipboard alone (`ConnectionOutputs`).
 */
export const ConnectionPanel = ({ source }: { source: ConnectionSource }) => {
  const [nodeChoice, setNodeChoice] = useState<NodeChoice>('first')
  const description = describeConnection(source, nodeChoice)
  const chooser = hasNodeChoice(source.instance) ? (
    <SelectField
      label={`Nodes named for ${source.user.username}`}
      hint={NODE_CHOICE_HINT}
      value={nodeChoice}
      onChange={(event) => {
        setNodeChoice(event.target.value as NodeChoice)
      }}
    >
      <option value="first">First node</option>
      <option value="by_role">By role</option>
    </SelectField>
  ) : null

  if (source.secretId === null) {
    return (
      <div className="flex flex-col gap-3">
        {chooser}
        <p className="text-xs text-ink-muted">{NO_PASSWORD_NOTE}</p>
        <ConnectionOutputs description={description} password={null} readPassword={null} />
      </div>
    )
  }

  return (
    <RevealableConnection secretId={source.secretId} username={source.user.username} description={description}>
      {chooser}
    </RevealableConnection>
  )
}

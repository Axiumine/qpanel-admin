import { useState } from 'react'

import { CopyBox } from '@/components/ssh/CopyBox'
import type { Knocking } from '@/components/ssh/KnockButtons'
import { KnockButtons } from '@/components/ssh/KnockButtons'
import { ContentError } from '@/components/ui/ErrorToast'
import { SelectField } from '@/components/ui/SelectField'
import { SSH_COMMANDS_NEED_ADDRESS, SSH_COMMANDS_UNWRITABLE } from '@/ssh/messages'
import type { SshAddress, SshEndpoint, SshUser } from '@/ssh/outputs'
import { sshOutputs } from '@/ssh/outputs'

interface SshCommandsProps {
  knocking: Knocking
  idServer: string
  serverName: string
  endpoint: SshEndpoint | null
  /** The server's other addresses, any of which the commands can be written for. */
  addresses: readonly SshAddress[]
  user: SshUser
}

/**
 * The commands that log a user in: the knock of each host that has one, `ssh` for each way to log in and the `~/.ssh/config` block, each
 * in a box with its copy button, for the server's address or for one of its others, as chosen. The route and the knock stay the same.
 * None holds a secret: those are typed at the prompt. They are built on every render and kept nowhere. Above them, for a server that
 * knocks and is reached directly, the buttons that have qPanel send the knock itself (`KnockButtons`).
 */
export const SshCommands = ({ knocking, idServer, serverName, endpoint, addresses, user }: SshCommandsProps) => {
  const [chosen, setChosen] = useState<string>()

  if (endpoint === null) return <p className="text-sm text-ink-muted">{SSH_COMMANDS_NEED_ADDRESS}</p>

  // An address that is gone from the list falls back to the main one.
  const address = addresses.find(({ id }) => id === chosen)
  const reached = address === undefined ? endpoint : { ...endpoint, host: address.host, port: address.port }
  // The `Host` of another address has its own name: pasted beside the main one's under one name, `ssh` would only use the first.
  const named = address === undefined ? serverName : `${serverName} via ${address.label}`
  const outputs = sshOutputs(named, reached, user)

  return (
    <div className="flex flex-col gap-2">
      {addresses.length === 0 ? null : (
        <div className="max-w-xl">
          {/* Uncontrolled: when the chosen option goes, the browser selects the first one, the main address, as the lookup above does. */}
          <SelectField
            label={`Address to reach ${user.username}`}
            onChange={(event) => {
              setChosen(event.target.value)
            }}
          >
            <option value="">{`Main address (${endpoint.host})`}</option>
            {addresses.map(({ id, label, host }) => (
              <option key={id} value={id}>
                {`${label} (${host})`}
              </option>
            ))}
          </SelectField>
        </div>
      )}
      <KnockButtons knocking={knocking} idServer={idServer} serverName={serverName} endpoint={endpoint} />
      {outputs === null ? (
        <ContentError message={SSH_COMMANDS_UNWRITABLE} />
      ) : (
        outputs.map((output) => (
          <CopyBox key={output.id} label={output.label} copyName={`${output.label} of ${user.username}`} text={output.text} />
        ))
      )}
    </div>
  )
}

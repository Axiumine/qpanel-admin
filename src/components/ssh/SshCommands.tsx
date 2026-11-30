import { CopyBox } from '@/components/ssh/CopyBox'
import { FormError } from '@/components/ui/FormError'
import { SSH_COMMANDS_NEED_ADDRESS, SSH_COMMANDS_UNWRITABLE } from '@/ssh/messages'
import type { SshEndpoint, SshUser } from '@/ssh/outputs'
import { sshOutputs } from '@/ssh/outputs'

interface SshCommandsProps {
  serverName: string
  endpoint: SshEndpoint | null
  user: SshUser
}

/**
 * The commands that log a user in: the knock of each host that has one, `ssh` for each way to log in and the `~/.ssh/config` block, each
 * in a box with its copy button. None holds a secret: those are typed at the prompt. They are built on every render and kept nowhere.
 */
export const SshCommands = ({ serverName, endpoint, user }: SshCommandsProps) => {
  if (endpoint === null) return <p className="text-sm text-ink-muted">{SSH_COMMANDS_NEED_ADDRESS}</p>

  const outputs = sshOutputs(serverName, endpoint, user)

  if (outputs === null) return <FormError message={SSH_COMMANDS_UNWRITABLE} />

  return (
    <div className="flex flex-col gap-2">
      {outputs.map((output) => (
        <CopyBox key={output.id} label={output.label} copyName={`${output.label} of ${user.username}`} text={output.text} />
      ))}
    </div>
  )
}

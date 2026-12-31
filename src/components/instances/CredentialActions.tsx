import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen } from '@/components/ui/icons'
import type { EngineName } from '@/instances/engines'
import type { EngineWords } from '@/instances/words'
import { ENGINE_WORDS } from '@/instances/words'

/** What the dialog that asks before a delete says, for each kind of credential, in the engine's words. */
const deletionOf = (kind: CredentialKind, words: EngineWords): { title: string; description: string } =>
  kind === 'account'
    ? {
        title: 'Delete this account?',
        description: `The account and its stored ${words.secret} will be deleted. This cannot be undone.`
      }
    : {
        title: `Delete this ${words.user}?`,
        description: `${words.userDeletion} and its links to subdomains will be deleted. This cannot be undone.`
      }

interface CredentialActionsProps {
  kind: CredentialKind
  /** The engine of the instance: a Qdrant user is an API key. */
  engine: EngineName
  username: string
  onEdit: () => void
  /** Called once the admin has confirmed the delete. */
  onDelete: () => void
}

/** Edit and delete, the two actions of a management account or an application database user on the instance's page. */
export const CredentialActions = ({ kind, engine, username, onEdit, onDelete }: CredentialActionsProps) => {
  const words = ENGINE_WORDS[engine]
  const noun = kind === 'account' ? 'account' : words.user
  const { title, description } = deletionOf(kind, words)

  return (
    <>
      <IconButton label={`Edit ${noun} ${username}`} tooltip={`Edit ${noun}`} onClick={onEdit}>
        <IconPen />
      </IconButton>
      <DeleteButton
        action={`Delete ${noun}`}
        label={`Delete ${noun} ${username}`}
        title={title}
        description={description}
        onConfirm={onDelete}
      />
    </>
  )
}

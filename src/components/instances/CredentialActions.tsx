import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen } from '@/components/ui/icons'

/** What the dialog that asks before a delete says, for each kind of credential. */
const DELETE: Record<CredentialKind, { title: string; description: string }> = {
  account: {
    title: 'Delete this account?',
    description: 'The account and its stored password will be deleted. This cannot be undone.'
  },
  user: {
    title: 'Delete this user?',
    description: 'The user, its stored password and its links to subdomains will be deleted. This cannot be undone.'
  }
}

interface CredentialActionsProps {
  kind: CredentialKind
  username: string
  onEdit: () => void
  /** Called once the admin has confirmed the delete. */
  onDelete: () => void
}

/** Edit and delete, the two actions of a management account or an application database user on the instance's page. */
export const CredentialActions = ({ kind, username, onEdit, onDelete }: CredentialActionsProps) => (
  <>
    <IconButton label={`Edit ${kind} ${username}`} tooltip={`Edit ${kind}`} onClick={onEdit}>
      <IconPen />
    </IconButton>
    <DeleteButton
      action={`Delete ${kind}`}
      label={`Delete ${kind} ${username}`}
      title={DELETE[kind].title}
      description={DELETE[kind].description}
      onConfirm={onDelete}
    />
  </>
)

import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import { ConnectionDisclosure } from '@/components/connection/ConnectionDisclosure'
import { RevealPassword } from '@/components/instances/RevealPassword'
import { RoleChips } from '@/components/instances/RoleChips'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconTrash } from '@/components/ui/icons'

/** A management account or an application database user, as the service answers it: never a password. */
export interface Credential {
  readonly id: string
  readonly username: string
  /** MongoDB's authSource: a management account's only. */
  readonly authDatabase?: string | null
  readonly hostPattern: string | null
  readonly roles: readonly string[]
  readonly hasPassword: boolean
  readonly secretId: string | null
  readonly unknownRoles: readonly string[]
  readonly notes: string | null
}

/** What differs between the two kinds: the level of the heading (an account hangs from a section, a user from its database) and the words of the delete. */
const KIND: Record<CredentialKind, { heading: 'h3' | 'h4'; deleteTitle: string; deleteDescription: string }> = {
  account: {
    heading: 'h3',
    deleteTitle: 'Delete this account?',
    deleteDescription: 'The account and its stored password will be deleted. This cannot be undone.'
  },
  user: {
    heading: 'h4',
    deleteTitle: 'Delete this user?',
    deleteDescription: 'The user, its stored password and its links to subdomains will be deleted. This cannot be undone.'
  }
}

interface CredentialCardProps {
  kind: CredentialKind
  credential: Credential
  onEdit: () => void
  /** Called once the admin has confirmed the delete. */
  onDelete: () => void
}

/**
 * What a credential shows when it is not being edited: its username and whether a password is stored, its parts, its roles (each with a
 * warning when the catalogue does not know it), its notes, a "Reveal" button for the password and a "Connection" button for its
 * connection strings. Never a password: the two buttons are the only way to one.
 */
export const CredentialCard = ({ kind, credential, onEdit, onDelete }: CredentialCardProps) => {
  const { heading: Heading, deleteTitle, deleteDescription } = KIND[kind]

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Heading className="font-semibold">{credential.username}</Heading>
          <Badge tone="neutral">{credential.hasPassword ? 'Password stored' : 'No password'}</Badge>
        </div>
        <div className="flex gap-2">
          <IconButton label={`Edit ${kind} ${credential.username}`} tooltip={`Edit ${kind}`} onClick={onEdit}>
            <IconPen />
          </IconButton>
          <ConfirmDialog
            trigger={
              <IconButton variant="danger" label={`Delete ${kind} ${credential.username}`} tooltip={`Delete ${kind}`}>
                <IconTrash />
              </IconButton>
            }
            title={deleteTitle}
            description={deleteDescription}
            confirmLabel={`Delete ${kind}`}
            confirmIcon={<IconTrash />}
            cancelLabel="Cancel deletion"
            onConfirm={onDelete}
          />
        </div>
      </div>
      {credential.authDatabase ? (
        <p className="text-sm text-ink-muted">Authentication database: {credential.authDatabase}</p>
      ) : null}
      {credential.hostPattern ? <p className="text-sm text-ink-muted">Host part: {credential.hostPattern}</p> : null}
      {credential.roles.length === 0 ? null : (
        <RoleChips label={`Roles of ${credential.username}`} roles={credential.roles} unknown={credential.unknownRoles} />
      )}
      {credential.notes ? <p className="text-sm whitespace-pre-wrap">{credential.notes}</p> : null}
      {credential.secretId ? <RevealPassword secretId={credential.secretId} username={credential.username} /> : null}
      <ConnectionDisclosure kind={kind} id={credential.id} label={credential.username} />
    </>
  )
}

import { StoredPassword } from '@/components/instances/StoredPassword'
import type { SystemUserSaveValues } from '@/components/systemUsers/SystemUserForm'
import { SystemUserForm } from '@/components/systemUsers/SystemUserForm'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen } from '@/components/ui/icons'
import { NoteText } from '@/components/ui/NoteText'
import { type SystemUser, systemUserToFormInput } from '@/systemUsers/schemas'

interface SystemUserCardProps {
  user: SystemUser
  editing: boolean
  onEdit: () => void
  onSave: (values: SystemUserSaveValues) => Promise<string | null>
  onCancel: () => void
  /** Called once the admin has confirmed the delete. */
  onDelete: () => void
}

/**
 * One system user of a server: its name and, when recorded, its password, shell and notes. Editing gives the card to the form, which
 * drops a revealed value with it.
 */
export const SystemUserCard = ({ user, editing, onEdit, onSave, onCancel, onDelete }: SystemUserCardProps) => (
  <article
    aria-label={`System user ${user.username}`}
    className="flex flex-col gap-4 rounded-box border border-line bg-surface p-4"
  >
    {editing ? (
      <SystemUserForm
        initial={systemUserToFormInput(user)}
        hasPassword={Boolean(user.passwordSecretId)}
        submitLabel="Save system user"
        onSave={onSave}
        onCancel={onCancel}
      />
    ) : (
      <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-mono text-base font-semibold break-all">{user.username}</h3>
          <div className="flex gap-2">
            <IconButton label={`Edit system user ${user.username}`} tooltip="Edit user" onClick={onEdit}>
              <IconPen />
            </IconButton>
            <DeleteButton
              action="Delete system user"
              label={`Delete system user ${user.username}`}
              tooltip="Delete user"
              title="Delete this system user?"
              description={`${user.username} and its stored password will be deleted. This cannot be undone.`}
              onConfirm={onDelete}
            />
          </div>
        </div>
        {user.passwordSecretId ? (
          <div>
            <p className="text-xs text-ink-muted">Password</p>
            <StoredPassword secretId={user.passwordSecretId} owner={user.username} />
          </div>
        ) : null}
        {user.shell ? (
          <div>
            <p className="text-xs text-ink-muted">Shell</p>
            <p className="font-mono text-sm break-all">{user.shell}</p>
          </div>
        ) : null}
        {user.notes ? (
          <p className="text-sm">
            <NoteText>{user.notes}</NoteText>
          </p>
        ) : null}
      </>
    )}
  </article>
)

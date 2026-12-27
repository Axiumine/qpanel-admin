import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateSystemUserDocument } from '@/api/operations/adminResource/createSystemUser'
import { DeleteSystemUserDocument } from '@/api/operations/adminResource/deleteSystemUser'
import { UpdateSystemUserDocument } from '@/api/operations/adminResource/updateSystemUser'
import { SystemUserCard } from '@/components/systemUsers/SystemUserCard'
import type { SystemUserSaveValues } from '@/components/systemUsers/SystemUserForm'
import { SystemUserForm } from '@/components/systemUsers/SystemUserForm'
import { IconButton } from '@/components/ui/IconButton'
import { IconUserPlus } from '@/components/ui/icons'
import { focusFirstField } from '@/lib/focusFirstField'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'
import type { SshServer } from '@/ssh/outputs'
import { systemUserCreateFailure, systemUserDeleteFailure, systemUserUpdateFailure } from '@/systemUsers/messages'
import { EMPTY_SYSTEM_USER, type SystemUser } from '@/systemUsers/schemas'

/** The one form that is open: a new user's, or that of the user being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

interface SystemUsersProps {
  server: SshServer
  /** Called after anything was added, rewritten or deleted: the page asks the service for the server again. */
  onChanged: () => void
}

/**
 * The system users of a server, a list apart from its SSH users: one card each, added, edited and deleted in place, one form at a
 * time. Every change is followed by a new read of the server.
 */
export const SystemUsers = ({ server, onChanged }: SystemUsersProps) => {
  const client = useClient()
  const toasts = useToasts()
  /** A refused delete is said in a toast. */
  const { editor, report, open, close, done } = useOneEditor<Editor>(onChanged)

  const create = async (values: SystemUserSaveValues): Promise<string | null> => {
    const input = { idServer: server.id, ...values }
    const result = await client.mutation(CreateSystemUserDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createSystemUser === undefined) return systemUserCreateFailure(result.error)

    done()
    return null
  }

  const update = async (id: string, input: SystemUserSaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateSystemUserDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateSystemUser === undefined) return systemUserUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (user: SystemUser) => {
    const result = await client.mutation(DeleteSystemUserDocument, { id: user.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSystemUser !== true) {
      report(systemUserDeleteFailure(result.error))
      return
    }

    report(null)
    toasts.show({ message: `Deleted the system user ${user.username}.` })
    onChanged()
  }

  return (
    <section aria-label="System users" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">System users</h2>
        <IconButton
          variant="primary"
          label="Add system user"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconUserPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div
          ref={focusFirstField}
          role="group"
          aria-label="New system user"
          className="rounded-box border border-line bg-surface p-4"
        >
          <SystemUserForm initial={EMPTY_SYSTEM_USER} submitLabel="Save new system user" onSave={create} onCancel={close} />
        </div>
      ) : null}

      {server.systemUsers.length === 0 ? <p className="text-sm text-ink-muted">No system users yet.</p> : null}
      <div className="card-grid wide-editor">
        {server.systemUsers.map((user) => (
          <SystemUserCard
            key={user.id}
            user={user}
            editing={editor?.kind === 'edit' && editor.id === user.id}
            onEdit={() => {
              open({ kind: 'edit', id: user.id })
            }}
            onSave={(values) => update(user.id, values)}
            onCancel={close}
            onDelete={() => void remove(user)}
          />
        ))}
      </div>
    </section>
  )
}

import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateSystemUserDocument } from '@/api/operations/adminResource/createSystemUser'
import { DeleteSystemUserDocument } from '@/api/operations/adminResource/deleteSystemUser'
import { UpdateSystemUserDocument } from '@/api/operations/adminResource/updateSystemUser'
import type { SystemUserSaveValues } from '@/components/systemUsers/SystemUserForm'
import { SystemUserForm } from '@/components/systemUsers/SystemUserForm'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconUserPlus } from '@/components/ui/icons'
import type { LineColumn } from '@/components/ui/LineTable'
import { Line, LineTable, notesColumns, passwordColumn } from '@/components/ui/LineTable'
import { OneLine } from '@/components/ui/OneLine'
import { focusFirstField } from '@/lib/focusFirstField'
import { EMPTY_CELL } from '@/lib/format'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'
import type { SshServer } from '@/ssh/outputs'
import { systemUserCreateFailure, systemUserDeleteFailure, systemUserUpdateFailure } from '@/systemUsers/messages'
import { EMPTY_SYSTEM_USER, type SystemUser, systemUserToFormInput } from '@/systemUsers/schemas'

/** The one form that is open: a new user's, or that of the user being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

const NAME_COLUMN: LineColumn<SystemUser> = {
  header: 'User',
  sizing: 'w-[26%] max-w-0',
  value: (user) => user.username,
  cell: (user) => <OneLine className="font-mono">{user.username}</OneLine>
}

const PASSWORD_COLUMN = passwordColumn<SystemUser>(
  (user) => user.passwordSecretId ?? null,
  (user) => user.username
)

const SHELL_COLUMN: LineColumn<SystemUser> = {
  header: 'Shell',
  value: (user) => user.shell || null,
  cell: (user) => (user.shell ? <OneLine className="font-mono">{user.shell}</OneLine> : EMPTY_CELL)
}

interface SystemUsersProps {
  server: SshServer
  /** Called after anything was added, rewritten or deleted: the page asks the service for the server again. */
  onChanged: () => void
}

/**
 * The system users of a server, a list apart from its SSH users: a table with a line each, sorted and filtered by its columns, added,
 * edited and deleted in place, one form at a time. Every change is followed by a new read of the server.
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

  const columns = [NAME_COLUMN, PASSWORD_COLUMN, SHELL_COLUMN, ...notesColumns(server.systemUsers)]

  /** The form of the user being edited, `null` for every other one. */
  const form = (user: SystemUser) =>
    editor?.kind === 'edit' && editor.id === user.id ? (
      <div role="group" aria-label={`System user ${user.username}`}>
        <SystemUserForm
          initial={systemUserToFormInput(user)}
          hasPassword={Boolean(user.passwordSecretId)}
          submitLabel="Save system user"
          onSave={(values) => update(user.id, values)}
          onCancel={close}
        />
      </div>
    ) : null

  const buttons = (user: SystemUser) => (
    <>
      <IconButton
        label={`Edit system user ${user.username}`}
        tooltip="Edit user"
        onClick={() => {
          open({ kind: 'edit', id: user.id })
        }}
      >
        <IconPen />
      </IconButton>
      <DeleteButton
        action="Delete system user"
        label={`Delete system user ${user.username}`}
        tooltip="Delete user"
        title="Delete this system user?"
        description={`${user.username} and its stored password will be deleted. This cannot be undone.`}
        onConfirm={() => void remove(user)}
      />
    </>
  )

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

      {server.systemUsers.length === 0 ? (
        <p className="text-sm text-ink-muted">No system users yet.</p>
      ) : (
        <LineTable
          label="System users"
          rows={server.systemUsers}
          columns={columns}
          editor={form}
          line={(user) => <Line row={user} columns={columns} actions={buttons(user)} />}
        />
      )}
    </section>
  )
}

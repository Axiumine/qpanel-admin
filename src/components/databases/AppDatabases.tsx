import { useState } from 'react'
import { useClient } from 'urql'

import { accountToFormInput, EMPTY_ACCOUNT } from '@/accounts/form'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateAppDatabaseDocument } from '@/api/operations/adminResource/createAppDatabase'
import { CreateAppDatabaseUserDocument } from '@/api/operations/adminResource/createAppDatabaseUser'
import { DeleteAppDatabaseDocument } from '@/api/operations/adminResource/deleteAppDatabase'
import { DeleteAppDatabaseUserDocument } from '@/api/operations/adminResource/deleteAppDatabaseUser'
import { UpdateAppDatabaseDocument } from '@/api/operations/adminResource/updateAppDatabase'
import { UpdateAppDatabaseUserDocument } from '@/api/operations/adminResource/updateAppDatabaseUser'
import { DatabaseNameForm } from '@/components/databases/DatabaseNameForm'
import type { LinkedSubdomain } from '@/components/databases/DatabaseSubdomains'
import { DatabaseSubdomains } from '@/components/databases/DatabaseSubdomains'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import { CredentialActions } from '@/components/instances/CredentialActions'
import { credentialColumns } from '@/components/instances/credentialColumns'
import type { Credential } from '@/components/instances/CredentialTable'
import { CredentialTable } from '@/components/instances/CredentialTable'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconTrash, IconUserPlus } from '@/components/ui/icons'
import {
  databaseCreateFailure,
  databaseDeleteFailure,
  databaseUpdateFailure,
  userCreateFailure,
  userDeleteFailure,
  userUpdateFailure
} from '@/databases/messages'
import type { EngineName, TopologyName } from '@/instances/engines'

interface AppDatabase {
  readonly id: string
  readonly name: string
  readonly subdomains: readonly LinkedSubdomain[]
  readonly users: readonly Credential[]
}

export interface AppDatabasesProps {
  /**
   * The instance the databases belong to: its id, its engine, which decides what a name and a user are, and its topology (a Redis Cluster
   * has one database name).
   */
  instance: { readonly id: string; readonly engine: EngineName; readonly topology: TopologyName }
  /** The instance's application databases, each with its users, as the service answers them: never a password. */
  databases: readonly AppDatabase[]
  /** Called after anything was added, rewritten or deleted: the page asks the service for the instance again. */
  onChanged: () => void
}

/** The one form that is open: the section has at most one at a time, and opening another drops the first. */
type Editor =
  | { readonly kind: 'addDatabase' }
  | { readonly kind: 'renameDatabase'; readonly id: string }
  | { readonly kind: 'addUser'; readonly idAppDatabase: string }
  | { readonly kind: 'editUser'; readonly id: string }

/** A refusal of a delete, said under the database or the user it was about. */
interface Problem {
  readonly id: string
  readonly message: string
}

/**
 * An instance's application databases and their users: the credentials an application connects with, as opposed to the management
 * accounts the agency administers the instance with. Add, rename, edit and delete work in place, one form at a time, and each is
 * followed by a new read of the instance (`onChanged`). The users of each database are a table, as the management accounts are
 * (`CredentialTable`): a line each, with the password and a "Connection" button for its connection strings.
 */
export const AppDatabases = ({ instance, databases, onChanged }: AppDatabasesProps) => {
  const client = useClient()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)

  const open = (next: Editor) => {
    setProblem(null)
    setEditor(next)
  }

  const close = () => {
    setEditor(null)
  }

  const done = () => {
    setEditor(null)
    onChanged()
  }

  const createDatabase = async (name: string): Promise<string | null> => {
    const input = { idDbInstance: instance.id, name }
    const result = await client.mutation(CreateAppDatabaseDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createAppDatabase === undefined) return databaseCreateFailure(result.error)

    done()
    return null
  }

  const renameDatabase = async (id: string, name: string): Promise<string | null> => {
    const result = await client.mutation(UpdateAppDatabaseDocument, { id, input: { name } }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateAppDatabase === undefined) return databaseUpdateFailure(result.error)

    done()
    return null
  }

  const deleteDatabase = async (id: string) => {
    const result = await client.mutation(DeleteAppDatabaseDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteAppDatabase !== true) {
      setProblem({ id, message: databaseDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    onChanged()
  }

  const createUser = async (idAppDatabase: string, values: AccountSaveValues): Promise<string | null> => {
    const input = { idAppDatabase, ...values }
    const result = await client.mutation(CreateAppDatabaseUserDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createAppDatabaseUser === undefined) return userCreateFailure(result.error)

    done()
    return null
  }

  const updateUser = async (id: string, input: AccountSaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateAppDatabaseUserDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateAppDatabaseUser === undefined) return userUpdateFailure(result.error)

    done()
    return null
  }

  const deleteUser = async (id: string) => {
    const result = await client.mutation(DeleteAppDatabaseUserDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteAppDatabaseUser !== true) {
      setProblem({ id, message: userDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    onChanged()
  }

  return (
    <section aria-label="Application databases" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Application databases</h2>
        <IconButton
          label="Add database"
          onClick={() => {
            open({ kind: 'addDatabase' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'addDatabase' ? (
        <div className="rounded-box border border-line bg-surface p-4">
          <DatabaseNameForm instance={instance} submitLabel="Save new database" onSave={createDatabase} onCancel={close} />
        </div>
      ) : null}

      {databases.length === 0 ? (
        <p className="text-sm text-ink-muted">No application databases yet.</p>
      ) : (
        <ul aria-label="Instance databases" className="flex flex-col gap-3">
          {databases.map((database) => (
            <li key={database.id} className="flex flex-col gap-3 rounded-box border border-line bg-surface p-4">
              {editor?.kind === 'renameDatabase' && editor.id === database.id ? (
                <DatabaseNameForm
                  instance={instance}
                  initial={{ name: database.name }}
                  submitLabel="Save database"
                  onSave={(name) => renameDatabase(database.id, name)}
                  onCancel={close}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{database.name}</h3>
                  <div className="flex gap-2">
                    <IconButton
                      label={`Add user to ${database.name}`}
                      tooltip="Add user"
                      onClick={() => {
                        open({ kind: 'addUser', idAppDatabase: database.id })
                      }}
                    >
                      <IconUserPlus />
                    </IconButton>
                    <IconButton
                      label={`Rename database ${database.name}`}
                      tooltip="Rename database"
                      onClick={() => {
                        open({ kind: 'renameDatabase', id: database.id })
                      }}
                    >
                      <IconPen />
                    </IconButton>
                    <ConfirmDialog
                      trigger={
                        <IconButton variant="danger" label={`Delete database ${database.name}`} tooltip="Delete database">
                          <IconTrash />
                        </IconButton>
                      }
                      title="Delete this database?"
                      description="Deleting this database also deletes its users, their stored passwords and their links to subdomains. This cannot be undone."
                      confirmText="Delete"
                      confirmLabel="Delete database"
                      confirmIcon={<IconTrash />}
                      cancelLabel="Cancel deletion"
                      onConfirm={() => void deleteDatabase(database.id)}
                    />
                  </div>
                </div>
              )}
              {problem?.id === database.id ? <FormError message={problem.message} /> : null}

              <DatabaseSubdomains database={database.name} subdomains={database.subdomains} />

              {database.users.length === 0 ? (
                <p className="text-sm text-ink-muted">No users.</p>
              ) : (
                <CredentialTable
                  label={`Users of ${database.name}`}
                  kind="user"
                  rows={database.users}
                  nameOf={(user) => user.username}
                  columns={credentialColumns(instance.engine, 'user')}
                  problem={problem}
                  editor={(user) =>
                    editor?.kind === 'editUser' && editor.id === user.id ? (
                      <AccountForm
                        variant="user"
                        engine={instance.engine}
                        initial={accountToFormInput(user)}
                        initialRoles={user.roles}
                        hasPassword={user.hasPassword}
                        submitLabel="Save user"
                        onSave={(values) => updateUser(user.id, values)}
                        onCancel={close}
                      />
                    ) : null
                  }
                  actions={(user) => (
                    <CredentialActions
                      kind="user"
                      username={user.username}
                      onEdit={() => {
                        open({ kind: 'editUser', id: user.id })
                      }}
                      onDelete={() => void deleteUser(user.id)}
                    />
                  )}
                />
              )}

              {editor?.kind === 'addUser' && editor.idAppDatabase === database.id ? (
                <AccountForm
                  variant="user"
                  engine={instance.engine}
                  initial={EMPTY_ACCOUNT}
                  initialRoles={[]}
                  hasPassword={false}
                  submitLabel="Save new user"
                  onSave={(values) => createUser(database.id, values)}
                  onCancel={close}
                />
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

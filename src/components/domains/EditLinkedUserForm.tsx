import { useClient } from 'urql'

import { accountToFormInput } from '@/accounts/form'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { UpdateAppDatabaseDocument } from '@/api/operations/adminResource/updateAppDatabase'
import { UpdateAppDatabaseUserDocument } from '@/api/operations/adminResource/updateAppDatabaseUser'
import { DatabaseNameForm } from '@/components/databases/DatabaseNameForm'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import type { Credential } from '@/components/instances/CredentialTable'
import { databaseUpdateFailure, userUpdateFailure } from '@/databases/messages'
import type { EngineName } from '@/instances/engines'
import { useInstanceDatabases } from '@/instances/options'
import { ENGINE_WORDS } from '@/instances/words'

/** An application database user as a subdomain that uses it shows it, with everything its form edits. */
export interface LinkedUser extends Credential {
  readonly idAppDatabase: string
  readonly databaseName: string
  readonly idDbInstance: string
  readonly instanceName: string
  readonly engine: EngineName
}

interface EditLinkedUserFormProps {
  user: LinkedUser
  /** Called once the user, or the name of its database, has been saved: the form is done with then. */
  onSaved: () => void
  onCancel: () => void
}

/**
 * Edits, under a subdomain, a database user it uses, and the name of that user's database: each is saved by its own button, as on the
 * instance's page. Both are shared: whatever else uses this user or this database sees the change too.
 */
export const EditLinkedUserForm = ({ user, onSaved, onCancel }: EditLinkedUserFormProps) => {
  const client = useClient()
  const { instance, failed } = useInstanceDatabases(user.idDbInstance)

  const updateUser = async (input: AccountSaveValues): Promise<string | null> => {
    const variables = { id: user.id, input }
    const result = await client.mutation(UpdateAppDatabaseUserDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateAppDatabaseUser === undefined) return userUpdateFailure(result.error, user.engine)

    onSaved()
    return null
  }

  const renameDatabase = async (name: string): Promise<string | null> => {
    const variables = { id: user.idAppDatabase, input: { name } }
    const result = await client.mutation(UpdateAppDatabaseDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateAppDatabase === undefined) return databaseUpdateFailure(result.error, user.engine)

    onSaved()
    return null
  }

  return (
    <div role="group" aria-label={`Edit ${user.username} of ${user.databaseName}`} className="flex flex-col gap-4">
      <AccountForm
        variant="user"
        engine={user.engine}
        initial={accountToFormInput(user)}
        initialRoles={user.roles}
        hasPassword={user.hasPassword}
        submitLabel={`Save ${ENGINE_WORDS[user.engine].user}`}
        onSave={updateUser}
        onCancel={onCancel}
      />
      {instance === undefined ? (
        <InstanceStatus idInstance={user.idDbInstance} failed={failed} />
      ) : (
        <DatabaseNameForm
          instance={instance}
          initial={{ name: user.databaseName }}
          submitLabel={`Save ${ENGINE_WORDS[user.engine].database}`}
          onSave={renameDatabase}
        />
      )}
    </div>
  )
}

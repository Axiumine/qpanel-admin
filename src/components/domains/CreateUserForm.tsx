import { useState } from 'react'
import { useClient } from 'urql'

import { EMPTY_ACCOUNT } from '@/accounts/form'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateAppDatabaseDocument } from '@/api/operations/adminResource/createAppDatabase'
import { CreateAppDatabaseUserDocument } from '@/api/operations/adminResource/createAppDatabaseUser'
import { DatabaseNameForm } from '@/components/databases/DatabaseNameForm'
import { DatabaseSelect } from '@/components/databases/DatabaseSelect'
import { InstancePicker } from '@/components/databases/InstancePicker'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import { FormCorner } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { NEW_DATABASE, NO_DATABASE } from '@/databases/choice'
import { databaseCreateFailure, userCreateFailure } from '@/databases/messages'
import { useInstanceDatabases } from '@/instances/options'

interface CreateUserFormProps {
  /** Called with the id of the user once it exists, to link it. The form is done with it then. */
  onCreated: (idAppDatabaseUser: string) => Promise<void>
  onCancel: () => void
}

/**
 * Makes an application database user in place: the instance first, then its database (one that exists, or a new one, which is made as
 * soon as its name is saved), then the user. A database made and a user refused leaves the database there and chosen, so the user can be
 * tried again without making it twice.
 */
export const CreateUserForm = ({ onCreated, onCancel }: CreateUserFormProps) => {
  const client = useClient()
  const [{ idInstance, choice }, setPicked] = useState({ idInstance: '', choice: NO_DATABASE })
  const { instance, failed, reload } = useInstanceDatabases(idInstance)

  const chooseInstance = (id: string) => {
    setPicked({ idInstance: id, choice: NO_DATABASE })
  }

  const chooseDatabase = (next: string) => {
    setPicked({ idInstance, choice: next })
  }

  const createDatabase = async (name: string): Promise<string | null> => {
    const input = { idDbInstance: idInstance, name }
    const result = await client.mutation(CreateAppDatabaseDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()
    const database = result.data?.createAppDatabase

    if (database === undefined) return databaseCreateFailure(result.error)

    reload()
    // Another instance, or another database, may have been chosen meanwhile: the new one does not take its place.
    setPicked((current) =>
      current.idInstance === idInstance && current.choice === NEW_DATABASE ? { idInstance, choice: database.id } : current
    )
    return null
  }

  const createUser = async (values: AccountSaveValues): Promise<string | null> => {
    const input = { idAppDatabase: choice, ...values }
    const result = await client.mutation(CreateAppDatabaseUserDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()
    const user = result.data?.createAppDatabaseUser

    if (user === undefined) return userCreateFailure(result.error)

    await onCreated(user.id)
    return null
  }

  return (
    <div role="group" aria-label="New database user" className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel new database user" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="max-w-xl">
        <InstancePicker value={idInstance} onChange={chooseInstance} />
      </div>
      {instance === undefined ? (
        <InstanceStatus idInstance={idInstance} failed={failed} />
      ) : (
        <>
          <div className="max-w-xl">
            <DatabaseSelect databases={instance.appDatabases} value={choice} onChange={chooseDatabase} />
          </div>
          {choice === NEW_DATABASE ? (
            <DatabaseNameForm instance={instance} submitLabel="Save new database" onSave={createDatabase} />
          ) : null}
          {choice !== NO_DATABASE && choice !== NEW_DATABASE ? (
            <AccountForm
              key={choice}
              variant="user"
              engine={instance.engine}
              initial={EMPTY_ACCOUNT}
              initialRoles={[]}
              hasPassword={false}
              submitLabel="Save new user"
              onSave={createUser}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

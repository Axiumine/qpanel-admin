import { useState } from 'react'
import { useClient } from 'urql'

import { EMPTY_ACCOUNT } from '@/accounts/form'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateAppDatabaseDocument } from '@/api/operations/adminResource/createAppDatabase'
import { CreateAppDatabaseUserDocument } from '@/api/operations/adminResource/createAppDatabaseUser'
import { DatabaseNameForm } from '@/components/databases/DatabaseNameForm'
import { DatabaseSelect } from '@/components/databases/DatabaseSelect'
import { NewDatabaseUserFrame } from '@/components/databases/NewDatabaseUserFrame'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import { NEW_DATABASE, NO_DATABASE } from '@/databases/choice'
import { databaseCreateFailure, userCreateFailure } from '@/databases/messages'
import type { EngineName } from '@/instances/engines'
import { useInstanceDatabases } from '@/instances/options'
import { ENGINE_WORDS } from '@/instances/words'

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

  const createDatabase = async (engine: EngineName, name: string): Promise<string | null> => {
    const input = { idDbInstance: idInstance, name }
    const result = await client.mutation(CreateAppDatabaseDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()
    const database = result.data?.createAppDatabase

    if (database === undefined) return databaseCreateFailure(result.error, engine)

    reload()
    // Another instance, or another database, may have been chosen meanwhile: the new one does not take its place.
    setPicked((current) =>
      current.idInstance === idInstance && current.choice === NEW_DATABASE ? { idInstance, choice: database.id } : current
    )
    return null
  }

  const createUser = async (engine: EngineName, values: AccountSaveValues): Promise<string | null> => {
    const input = { idAppDatabase: choice, ...values }
    const result = await client.mutation(CreateAppDatabaseUserDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()
    const user = result.data?.createAppDatabaseUser

    if (user === undefined) return userCreateFailure(result.error, engine)

    await onCreated(user.id)
    return null
  }

  return (
    <NewDatabaseUserFrame
      idInstance={idInstance}
      onChooseInstance={chooseInstance}
      instance={instance}
      failed={failed}
      onCancel={onCancel}
    >
      {(instance) => (
        <>
          <div className="max-w-xl">
            <DatabaseSelect
              engine={instance.engine}
              databases={instance.appDatabases}
              value={choice}
              onChange={chooseDatabase}
            />
          </div>
          {choice === NEW_DATABASE ? (
            <DatabaseNameForm
              instance={instance}
              submitLabel={`Save new ${ENGINE_WORDS[instance.engine].database}`}
              onSave={(name) => createDatabase(instance.engine, name)}
            />
          ) : null}
          {choice !== NO_DATABASE && choice !== NEW_DATABASE ? (
            <AccountForm
              key={choice}
              variant="user"
              engine={instance.engine}
              initial={EMPTY_ACCOUNT}
              initialRoles={[]}
              hasPassword={false}
              submitLabel={`Save new ${ENGINE_WORDS[instance.engine].user}`}
              onSave={(values) => createUser(instance.engine, values)}
            />
          ) : null}
        </>
      )}
    </NewDatabaseUserFrame>
  )
}

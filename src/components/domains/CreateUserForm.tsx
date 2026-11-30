import { useState } from 'react'
import { useClient } from 'urql'

import { EMPTY_ACCOUNT } from '@/accounts/form'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateAppDatabaseDocument } from '@/api/operations/adminResource/createAppDatabase'
import { CreateAppDatabaseUserDocument } from '@/api/operations/adminResource/createAppDatabaseUser'
import { DatabaseNameForm } from '@/components/databases/DatabaseNameForm'
import { InstancePicker } from '@/components/databases/InstancePicker'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { databaseCreateFailure, userCreateFailure } from '@/databases/messages'
import { useInstanceDatabases } from '@/instances/options'

/** What the database picker answers before a database is chosen. */
const NO_DATABASE = ''
/** What the database picker answers for "make a new one": not an id, so no database can be mistaken for it. */
const NEW_DATABASE = 'new'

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
  const [idInstance, setIdInstance] = useState('')
  const [choice, setChoice] = useState(NO_DATABASE)
  const { instance, failed, reload } = useInstanceDatabases(idInstance)

  const chooseInstance = (id: string) => {
    setIdInstance(id)
    setChoice(NO_DATABASE)
  }

  const createDatabase = async (name: string): Promise<string | null> => {
    const input = { idDbInstance: idInstance, name }
    const result = await client.mutation(CreateAppDatabaseDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()
    const database = result.data?.createAppDatabase

    if (database === undefined) return databaseCreateFailure(result.error)

    reload()
    setChoice(database.id)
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

  const cancel = (
    <div>
      <IconButton label="Cancel new database user" onClick={onCancel}>
        <IconX />
      </IconButton>
    </div>
  )

  return (
    <div role="group" aria-label="New database user" className="flex max-w-xl flex-col gap-3">
      <InstancePicker value={idInstance} onChange={chooseInstance} />
      {instance === undefined ? (
        <>
          <InstanceStatus idInstance={idInstance} failed={failed} />
          {cancel}
        </>
      ) : (
        <>
          <SelectField
            label="Database"
            value={choice}
            onChange={(event) => {
              setChoice(event.target.value)
            }}
          >
            <option value={NO_DATABASE}>Choose a database</option>
            {instance.appDatabases.map((database) => (
              <option key={database.id} value={database.id}>
                {database.name}
              </option>
            ))}
            <option value={NEW_DATABASE}>New database</option>
          </SelectField>
          {choice === NO_DATABASE ? cancel : null}
          {choice === NEW_DATABASE ? (
            <DatabaseNameForm instance={instance} submitLabel="Create database" onSave={createDatabase} onCancel={onCancel} />
          ) : null}
          {choice !== NO_DATABASE && choice !== NEW_DATABASE ? (
            <AccountForm
              key={choice}
              variant="user"
              engine={instance.engine}
              initial={EMPTY_ACCOUNT}
              initialRoles={[]}
              hasPassword={false}
              submitLabel="Create user"
              onSave={createUser}
              onCancel={onCancel}
            />
          ) : null}
        </>
      )}
    </div>
  )
}

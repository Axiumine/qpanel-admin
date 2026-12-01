import { useState } from 'react'

import { EMPTY_ACCOUNT } from '@/accounts/form'
import { DatabaseSelect } from '@/components/databases/DatabaseSelect'
import { InstancePicker } from '@/components/databases/InstancePicker'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import { FormCorner } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { NEW_DATABASE, NO_DATABASE } from '@/databases/choice'
import { DATABASE_REFUSED } from '@/databases/messages'
import { databaseNameHint, databaseNameSchema, newDatabaseInput } from '@/databases/schemas'
import type { NewUserDraft } from '@/domains/drafts'
import { draftUserSchema, newDatabaseClash } from '@/domains/drafts'
import { useInstanceDatabases } from '@/instances/options'

type Instance = NonNullable<ReturnType<typeof useInstanceDatabases>['instance']>
type Database = Instance['appDatabases'][number]

interface NewUserDraftFormProps {
  /** The new users already listed: this one takes no database name and no username that one of them takes. */
  listed: readonly NewUserDraft[]
  /** Takes the user into the new subdomain's list. */
  onAdd: (draft: NewUserDraft) => void
  onCancel: () => void
}

/**
 * A database user to be made with a new subdomain: the instance, then its database (one that exists, or a new one, named here), then the
 * user. Nothing is sent to the service: the user, and the database if it is new, are made when the subdomain is saved. The password is
 * held with the rest of the form until then, and is shown nowhere.
 */
export const NewUserDraftForm = ({ listed, onAdd, onCancel }: NewUserDraftFormProps) => {
  const [idInstance, setIdInstance] = useState('')
  const [choice, setChoice] = useState(NO_DATABASE)
  /** The name of the new database: set whenever "New database" is chosen, which is when its field is there. */
  const [databaseName, setDatabaseName] = useState<string>()
  /** Why the name of the new database was refused. */
  const [nameProblem, setNameProblem] = useState<string>()
  const { instance, failed } = useInstanceDatabases(idInstance)

  const chooseInstance = (id: string) => {
    setIdInstance(id)
    setChoice(NO_DATABASE)
  }

  const chooseDatabase = (chosen: Instance, value: string) => {
    setChoice(value)
    setDatabaseName(newDatabaseInput(chosen).name ?? '')
    setNameProblem(undefined)
  }

  /** Says why the name of the new database is refused, beside its field, and answers the sentence of the form. */
  const refuseName = (problem: string): string => {
    setNameProblem(problem)
    return DATABASE_REFUSED
  }

  /** Lists the user `values` describes, on the database that exists (`database`) or on the new one, or says why not. */
  const add = (chosen: Instance, database: Database | undefined, values: AccountSaveValues): string | null => {
    const nameOf = (name: string) => `${values.username} of ${name} on ${chosen.name}`

    if (database !== undefined) {
      onAdd({ name: nameOf(database.name), roles: values.roles, input: { idAppDatabase: database.id, ...values } })
      return null
    }

    const parsed = databaseNameSchema(chosen).safeParse({ name: databaseName })

    // The one field has one rule broken at a time, so this is that sentence.
    if (!parsed.success) return refuseName(parsed.error.issues.map((issue) => issue.message).join())

    const { name } = parsed.data
    const clash = newDatabaseClash(chosen, name, listed)

    if (clash !== null) return refuseName(clash)

    onAdd({ name: nameOf(name), roles: values.roles, input: { newDatabase: { idDbInstance: chosen.id, name }, ...values } })
    return null
  }

  const database = instance?.appDatabases.find((candidate) => candidate.id === choice)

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
          <div className="flex max-w-xl flex-col gap-3">
            <DatabaseSelect
              databases={instance.appDatabases}
              value={choice}
              onChange={(value) => {
                chooseDatabase(instance, value)
              }}
            />
            {choice === NEW_DATABASE ? (
              <TextField
                label="Database name"
                autoComplete="off"
                hint={databaseNameHint(instance)}
                error={nameProblem}
                value={databaseName}
                onChange={(event) => {
                  setDatabaseName(event.target.value)
                  setNameProblem(undefined)
                }}
              />
            ) : null}
          </div>
          {choice === NO_DATABASE ? null : (
            <AccountForm
              key={choice}
              variant="user"
              engine={instance.engine}
              initial={EMPTY_ACCOUNT}
              schema={database === undefined ? undefined : draftUserSchema(instance.engine, database, listed)}
              initialRoles={[]}
              hasPassword={false}
              submitLabel="Save this user"
              onSave={(values) => Promise.resolve(add(instance, database, values))}
            />
          )}
        </>
      )}
    </div>
  )
}

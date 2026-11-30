import { useState } from 'react'

import { InstancePicker } from '@/components/databases/InstancePicker'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconLink, IconX } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { useInstanceDatabases } from '@/instances/options'

type Database = NonNullable<ReturnType<typeof useInstanceDatabases>['instance']>['appDatabases'][number]

interface LinkUserFormProps {
  /** Links the user and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onLink: (idAppDatabaseUser: string) => Promise<string | null>
  onCancel: () => void
}

interface UserChoiceProps {
  databases: readonly Database[]
  value: string
  onChange: (idAppDatabaseUser: string) => void
}

/** The users of an instance to choose from, listed under their database; a database with none is left out. */
const UserChoice = ({ databases, value, onChange }: UserChoiceProps) => {
  const withUsers = databases.filter((database) => database.users.length > 0)

  if (withUsers.length === 0) return <p className="text-sm text-ink-muted">This instance has no database users yet.</p>

  return (
    <SelectField
      label="User"
      value={value}
      onChange={(event) => {
        onChange(event.target.value)
      }}
    >
      <option value="">Choose a user</option>
      {withUsers.map((database) => (
        <optgroup key={database.id} label={database.name}>
          {database.users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.username}
            </option>
          ))}
        </optgroup>
      ))}
    </SelectField>
  )
}

/**
 * Chooses an existing application database user for a subdomain: the instance first, then one of its users, listed under their database.
 * Nothing is asked of the service about an instance until it is chosen, and choosing another one drops the user chosen before.
 */
export const LinkUserForm = ({ onLink, onCancel }: LinkUserFormProps) => {
  const [idInstance, setIdInstance] = useState('')
  const [idUser, setIdUser] = useState('')
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const { instance, failed } = useInstanceDatabases(idInstance)

  const chooseInstance = (id: string) => {
    setIdInstance(id)
    setIdUser('')
  }

  const link = async () => {
    setPending(true)
    setFailure(await onLink(idUser))
    setPending(false)
  }

  return (
    <div role="group" aria-label="Link a database user" className="flex max-w-xl flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <InstancePicker value={idInstance} onChange={chooseInstance} />
      {instance === undefined ? (
        <InstanceStatus idInstance={idInstance} failed={failed} />
      ) : (
        <UserChoice databases={instance.appDatabases} value={idUser} onChange={setIdUser} />
      )}
      <div className="flex gap-2">
        <IconButton variant="primary" label="Link user" disabled={idUser === '' || pending} onClick={() => void link()}>
          <IconLink />
        </IconButton>
        <IconButton label="Cancel linking a user" onClick={onCancel}>
          <IconX />
        </IconButton>
      </div>
    </div>
  )
}

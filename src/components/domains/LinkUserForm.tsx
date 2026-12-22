import { useState } from 'react'

import { InstancePicker } from '@/components/databases/InstancePicker'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import type { LinkedDraft } from '@/domains/drafts'
import { useInstanceDatabases } from '@/instances/options'
import { useSaveFailure } from '@/lib/useSaveFailure'

type Instance = NonNullable<ReturnType<typeof useInstanceDatabases>['instance']>

/** No user chosen: an id no user has, and no name, since nobody is never linked. */
const NOBODY = { id: '' } as LinkedDraft

interface LinkUserFormProps {
  /** Links the user and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onLink: (user: LinkedDraft) => Promise<string | null>
  onCancel: () => void
}

interface UserChoiceProps {
  instance: Instance
  value: string
  /** Called with the user chosen, named with its database and instance, or with nobody. */
  onChange: (user: LinkedDraft) => void
}

/** The users of an instance to choose from, listed under their database; a database with none is left out. */
const UserChoice = ({ instance, value, onChange }: UserChoiceProps) => {
  const withUsers = instance.appDatabases.filter((database) => database.users.length > 0)

  if (withUsers.length === 0) return <p className="text-sm text-ink-muted">This instance has no database users yet.</p>

  return (
    <SelectField
      label="User"
      value={value}
      onChange={(event) => {
        const users = withUsers.flatMap((database) =>
          database.users.map(({ id, username }) => ({ id, name: `${username} of ${database.name} on ${instance.name}` }))
        )

        onChange(users.find((user) => user.id === event.target.value) ?? NOBODY)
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
  const [user, setUser] = useState(NOBODY)
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useSaveFailure()
  const { instance, failed } = useInstanceDatabases(idInstance)

  const chooseInstance = (id: string) => {
    setIdInstance(id)
    setUser(NOBODY)
  }

  const link = async () => {
    setPending(true)
    setFailure(await onLink(user))
    setPending(false)
  }

  return (
    <div role="group" aria-label="Link a database user" className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel linking a user" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="flex max-w-xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        <InstancePicker value={idInstance} onChange={chooseInstance} />
        {instance === undefined ? (
          <InstanceStatus idInstance={idInstance} failed={failed} />
        ) : (
          <UserChoice instance={instance} value={user.id} onChange={setUser} />
        )}
      </div>
      <SaveButton type="button" label="Save linked user" disabled={user.id === '' || pending} onClick={() => void link()} />
    </div>
  )
}

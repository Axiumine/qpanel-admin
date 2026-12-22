import type { ReactNode } from 'react'

import { InstancePicker } from '@/components/databases/InstancePicker'
import { InstanceStatus } from '@/components/databases/InstanceStatus'
import { FormCorner } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'

interface NewDatabaseUserFrameProps<Instance> {
  idInstance: string
  onChooseInstance: (idInstance: string) => void
  /** The chosen instance, once it has been read, and whether it could not be. */
  instance: Instance | undefined
  failed: boolean
  onCancel: () => void
  /** The rest of the form: the database, then the user. Drawn once the instance is there. */
  children: (instance: Instance) => ReactNode
}

/** What making a database user starts with, now (`CreateUserForm`) or with a new subdomain (`NewUserDraftForm`): the instance. */
export const NewDatabaseUserFrame = <Instance,>({
  idInstance,
  onChooseInstance,
  instance,
  failed,
  onCancel,
  children
}: NewDatabaseUserFrameProps<Instance>) => (
  <div role="group" aria-label="New database user" className="flex flex-col gap-3">
    <FormCorner>
      <IconButton label="Cancel new database user" onClick={onCancel}>
        <IconX />
      </IconButton>
    </FormCorner>
    <div className="max-w-xl">
      <InstancePicker value={idInstance} onChange={onChooseInstance} />
    </div>
    {instance === undefined ? <InstanceStatus idInstance={idInstance} failed={failed} /> : children(instance)}
  </div>
)

import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { SelectField } from '@/components/ui/SelectField'
import { nodeRoleOptions } from '@/instances/nodeRoles'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'

interface NodeRoleFieldProps {
  /** The place of the node in the list. */
  index: number
  /** The role the node's row starts with. It stays on offer, whatever is chosen later, when the engine's list does not have it. */
  initial: string
}

/** The role of a node: a choice among the engine's roles, or none. */
export const NodeRoleField = ({ index, initial }: NodeRoleFieldProps) => {
  const {
    register,
    control,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const engine = useWatch({ control, name: 'engine' })
  // The first value only: the row keeps its component when it is moved, and a move hands it the value chosen by then.
  const [saved] = useState(initial)

  return (
    <SelectField
      label={`Node ${String(index + 1)} role`}
      hint="Optional. What this server does."
      error={errors.nodes?.[index]?.nodeRole?.message}
      {...register(`nodes.${index}.nodeRole`)}
    >
      <option value="">No role</option>
      {nodeRoleOptions(engine, saved).map((role) => (
        <option key={role.value} value={role.value}>
          {role.label}
        </option>
      ))}
    </SelectField>
  )
}

import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'

import { SelectField } from '@/components/ui/SelectField'
import { nodeRoleOptions } from '@/instances/nodeRoles'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'

interface NodeRoleFieldProps {
  /** The place of the node in the list. */
  index: number
  /**
   * The role the node's row starts with. While the engine and the topology are those the row started with, it stays on offer, whatever
   * is chosen later, when their list does not have it.
   */
  initial: string
}

/** The role of a node: a choice among the roles of the engine and topology, or none. Nothing is drawn when there is nothing to choose. */
export const NodeRoleField = ({ index, initial }: NodeRoleFieldProps) => {
  const {
    register,
    control,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const engine = useWatch({ control, name: 'engine' })
  const topology = useWatch({ control, name: 'topology' })
  const layout = `${engine} ${topology}`
  // The first values only: the row keeps its component when it is moved, and a move hands it the value chosen by then.
  const [first] = useState(() => ({ role: initial, layout }))
  const options = nodeRoleOptions(engine, topology, layout === first.layout ? first.role : '')

  if (options.length === 0) return null

  return (
    <SelectField
      label={`Node ${String(index + 1)} role`}
      hint="Optional. What this server does."
      error={errors.nodes?.[index]?.nodeRole?.message}
      {...register(`nodes.${index}.nodeRole`)}
    >
      <option value="">No role</option>
      {options.map((role) => (
        <option key={role.value} value={role.value}>
          {role.label}
        </option>
      ))}
    </SelectField>
  )
}

import { useFieldArray, useFormContext } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import type { Option } from '@/domains/options'
import { EMPTY_NODE } from '@/instances/form'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'
import { NODES_MAX } from '@/instances/schemas'

interface NodeFieldsProps {
  /** The datacenters the picker of each node offers. */
  datacenters: readonly Option[]
  /** The sentence under each picker when it lists only the first of many, or `undefined`. */
  datacentersHint: string | undefined
}

/**
 * The nodes of an instance: one group of fields per server, in the order the admin wrote them, which the service keeps. Add, remove and
 * reorder; an instance has 1 to 50, so the last node cannot be removed and no more than 50 can be added. Each field is named with its
 * node's number (`Node 2 host`), so that a screen reader and a test can tell the rows apart.
 */
export const NodeFields = ({ datacenters, datacentersHint }: NodeFieldsProps) => {
  const {
    register,
    control,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const nodes = useFieldArray({ control, name: 'nodes' })
  const last = nodes.fields.length - 1

  return (
    <section aria-label="Nodes" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Nodes</h2>
      {nodes.fields.map((field, index) => {
        const number = String(index + 1)
        const problems = errors.nodes?.[index]

        return (
          <div
            key={field.id}
            role="group"
            aria-label={`Node ${number}`}
            className="flex flex-col gap-3 rounded-box border border-line p-4"
          >
            <SelectField
              label={`Node ${number} datacenter`}
              hint={datacentersHint}
              error={problems?.idDatacenter?.message}
              {...register(`nodes.${index}.idDatacenter`)}
            >
              <option value="">Choose a datacenter</option>
              {datacenters.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </SelectField>
            <TextField
              label={`Node ${number} host`}
              autoComplete="off"
              hint="A host name or an IP address, with no port."
              error={problems?.host?.message}
              {...register(`nodes.${index}.host`)}
            />
            <TextField
              label={`Node ${number} port`}
              autoComplete="off"
              inputMode="numeric"
              error={problems?.port?.message}
              {...register(`nodes.${index}.port`)}
            />
            <TextField
              label={`Node ${number} role`}
              autoComplete="off"
              hint="Optional. What it does: primary, secondary, arbiter, master, replica, sentinel, a shard."
              error={problems?.nodeRole?.message}
              {...register(`nodes.${index}.nodeRole`)}
            />
            <div className="flex gap-2">
              <Button
                variant="ghost"
                aria-label={`Move node ${number} up`}
                disabled={index === 0}
                onClick={() => {
                  nodes.move(index, index - 1)
                }}
              >
                Move up
              </Button>
              <Button
                variant="ghost"
                aria-label={`Move node ${number} down`}
                disabled={index === last}
                onClick={() => {
                  nodes.move(index, index + 1)
                }}
              >
                Move down
              </Button>
              <Button
                variant="ghost"
                aria-label={`Remove node ${number}`}
                disabled={last === 0}
                onClick={() => {
                  nodes.remove(index)
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        )
      })}
      <div>
        <Button
          variant="ghost"
          disabled={nodes.fields.length >= NODES_MAX}
          onClick={() => {
            nodes.append(EMPTY_NODE)
          }}
        >
          Add node
        </Button>
      </div>
    </section>
  )
}

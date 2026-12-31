import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'

import { NodeRoleField } from '@/components/instances/NodeRoleField'
import type { ListedServer, SavedServer } from '@/components/instances/NodeServerFields'
import { NodeServerFields } from '@/components/instances/NodeServerFields'
import { IconButton } from '@/components/ui/IconButton'
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import type { Option } from '@/domains/options'
import { EMPTY_NODE } from '@/instances/form'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'
import { NODES_MAX, STANDALONE_ONE_NODE } from '@/instances/schemas'

interface NodeFieldsProps {
  /** The datacenters the picker of each node offers. */
  datacenters: readonly Option[]
  /** The sentence under each picker when it lists only the first of many, or `undefined`. */
  datacentersHint: string | undefined
  /** The servers the saved nodes name. */
  servers?: readonly SavedServer[] | undefined
  /** Told of each server a node's picker lists. */
  onServerListed: (server: ListedServer) => void
}

/**
 * The nodes of an instance: one group of fields per server, in the order the admin wrote them, which the service keeps. Add, remove and
 * reorder; an instance has 1 to 50, so the last node cannot be removed and no more than 50 can be added. Each field is named with its
 * node's number (`Node 2 host`), so that a screen reader and a test can tell the rows apart.
 */
export const NodeFields = ({ datacenters, datacentersHint, servers, onServerListed }: NodeFieldsProps) => {
  const {
    register,
    control,
    setValue,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const nodes = useFieldArray({ control, name: 'nodes' })
  const last = nodes.fields.length - 1
  // A standalone instance has one node: no second is offered, and several already there stay, said to be too many, until the
  // admin removes them.
  const standalone = useWatch({ control, name: 'topology' }) === 'STANDALONE'
  const crowded = standalone && last > 0

  return (
    <section aria-label="Nodes" className="flex flex-col gap-3" data-invalid={crowded ? '' : undefined}>
      <h2 className="text-lg font-semibold">Nodes</h2>
      {crowded ? (
        <p role="alert" className="text-xs text-danger">
          {STANDALONE_ONE_NODE}
        </p>
      ) : null}
      {nodes.fields.map((field, index) => {
        const number = String(index + 1)
        const problems = errors.nodes?.[index]

        return (
          <div
            key={field.id}
            role="group"
            aria-label={`Node ${number}`}
            className="field-grid rounded-box border border-line p-4"
          >
            <div className="col-span-full flex justify-end gap-2">
              <IconButton
                label={`Move node ${number} up`}
                tooltip="Move node up"
                disabled={index === 0}
                onClick={() => {
                  nodes.move(index, index - 1)
                }}
              >
                <IconArrowUp />
              </IconButton>
              <IconButton
                label={`Move node ${number} down`}
                tooltip="Move node down"
                disabled={index === last}
                onClick={() => {
                  nodes.move(index, index + 1)
                }}
              >
                <IconArrowDown />
              </IconButton>
              <IconButton
                variant="danger"
                label={`Remove node ${number}`}
                tooltip="Remove node"
                disabled={last === 0}
                onClick={() => {
                  nodes.remove(index)
                }}
              >
                <IconTrash />
              </IconButton>
            </div>
            <SelectField
              label={`Node ${number} datacenter`}
              hint={datacentersHint}
              error={problems?.idDatacenter?.message}
              {...register(`nodes.${index}.idDatacenter`, {
                // A server is in one datacenter: the one chosen before is not in the new one.
                onChange: () => {
                  setValue(`nodes.${index}.idServer`, '')
                },
                // With no server any more, what was said of the blank IPs no longer holds.
                deps: `nodes.${index}.addresses`
              })}
            >
              <option value="">Choose a datacenter</option>
              {datacenters.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </SelectField>
            <NodeServerFields index={index} saved={servers} onServerListed={onServerListed} />
            <NodeRoleField index={index} initial={field.nodeRole} />
          </div>
        )
      })}
      {standalone ? null : (
        <div>
          <IconButton
            label="Add node"
            disabled={nodes.fields.length >= NODES_MAX}
            onClick={() => {
              // The focus goes to the new row's first field, its datacenter: what is chosen first.
              nodes.append(EMPTY_NODE)
            }}
          >
            <IconPlus />
          </IconButton>
        </div>
      )}
    </section>
  )
}

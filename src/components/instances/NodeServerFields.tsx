import type { ServerAddresses } from '@axiumine/qpanel-common/connection/defaults'
import { defaultNodePort, defaultServerAddress } from '@axiumine/qpanel-common/connection/defaults'
import { useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { ErrorToast } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import type { Option } from '@/domains/options'
import { moreThanListed, withCurrent } from '@/domains/options'
import { ENGINE_KEY } from '@/instances/engines'
import { EMPTY_ADDRESS } from '@/instances/form'
import { savedServerOf } from '@/instances/form'
import { useNodeServers } from '@/instances/options'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'
import { ADDRESSES_MAX, SERVER_HAS_NO_ADDRESS } from '@/instances/schemas'
import { SERVER_OPTIONS_UNAVAILABLE } from '@/servers/messages'

/** A server a saved node names, offered even when the picker's page lacks it. */
export interface SavedServer extends Option {
  readonly idDatacenter: string
}

/** A server a picker lists, with its addresses. */
export interface ListedServer extends ServerAddresses {
  readonly id: string
}

/** What is shown in a blank IP and port: what the node listens on when nothing is written. */
interface Defaults {
  readonly host: string | undefined
  readonly port: string
}

/**
 * The host and port pairs of a node: one row to start with, more on request. A blank part is the default, which the field shows.
 * The component is keyed by the node's place, so that a moved node reads the rows of its new place.
 *
 * The button that adds a pair is drawn in `addSlot`, the card's title row, and belongs here: this component holds the list.
 */
const AddressFields = ({ index, defaults, addSlot }: { index: number; defaults: Defaults; addSlot: HTMLElement | null }) => {
  const {
    register,
    control,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const addresses = useFieldArray({ control, name: `nodes.${index}.addresses` })
  const number = String(index + 1)

  return (
    <div className="flex min-w-0 flex-2 basis-80 flex-col gap-2">
      {addresses.fields.map((field, row) => {
        const problems = errors.nodes?.[index]?.addresses?.[row]
        // The first row has no number, the next ones their place.
        const place = row === 0 ? '' : ` ${String(row + 1)}`

        return (
          <div key={field.id} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <TextField
                label={`IP${place}`}
                autoComplete="off"
                placeholder={defaults.host}
                error={problems?.host?.message}
                {...register(`nodes.${index}.addresses.${row}.host`)}
              />
            </div>
            <div className="w-28 shrink-0">
              <TextField
                label={`Port${place}`}
                autoComplete="off"
                inputMode="numeric"
                placeholder={defaults.port}
                error={problems?.port?.message}
                {...register(`nodes.${index}.addresses.${row}.port`)}
              />
            </div>
            {addresses.fields.length === 1 ? null : (
              <div className="pt-6">
                <IconButton
                  variant="danger"
                  label={`Remove address ${String(row + 1)} of node ${number}`}
                  tooltip="Remove IP and port"
                  onClick={() => {
                    addresses.remove(row)
                  }}
                >
                  <IconTrash />
                </IconButton>
              </div>
            )}
          </div>
        )
      })}
      <p className="text-xs text-ink-muted">Write an IP or a port only if it differs from the default.</p>
      {addSlot === null
        ? null
        : createPortal(
            <Button
              variant="ghost"
              disabled={addresses.fields.length >= ADDRESSES_MAX}
              onClick={() => {
                addresses.append(EMPTY_ADDRESS)
              }}
            >
              Add IP
            </Button>,
            addSlot
          )}
    </div>
  )
}

interface NodeServerFieldsProps {
  /** The place of the node in the list. */
  index: number
  /** Where the button that adds an IP and port is drawn: `null` until the card's title row is on the page. */
  addSlot: HTMLElement | null
  /** The servers the saved nodes name. */
  saved?: readonly SavedServer[] | undefined
  /** Told of each server the picker lists: the form's schema needs its addresses. */
  onServerListed: (server: ListedServer) => void
}

/**
 * The fields of one datacenter's choice. The list is drawn anew when the servers arrive, so that a saved server is selected in it.
 */
const ServerRow = ({
  index,
  idDatacenter,
  addSlot,
  saved,
  onServerListed
}: NodeServerFieldsProps & { idDatacenter: string }) => {
  const {
    register,
    control,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const engine = useWatch({ control, name: 'engine' })
  const idServer = useWatch({ control, name: `nodes.${index}.idServer` })
  const nodeRole = useWatch({ control, name: `nodes.${index}.nodeRole` })
  const { servers, failed } = useNodeServers(idDatacenter)

  const listed = servers?.items.map((item) => ({ id: item.id, label: item.name })) ?? []
  const current = savedServerOf(saved, idDatacenter, idServer)
  // The saved server is offered while the list loads and when it cannot: the picker shows what the form holds.
  const options = withCurrent({ options: listed, total: listed.length }, current)
  const chosen = servers?.items.find((item) => item.id === idServer)
  const address = chosen === undefined ? null : defaultServerAddress(chosen)

  // Every server listed, not the chosen one alone: the check that runs as one is chosen already knows it. A layout effect, so
  // that the check knows a server by the time the screen shows it: an effect may run later, and a form sent in between would
  // pass a blank IP on a server that has none.
  useLayoutEffect(() => {
    servers?.items.forEach(onServerListed)
  }, [servers, onServerListed])

  const hint = (): string | undefined => {
    if (idDatacenter === '') return 'Choose a datacenter first.'
    if (servers === undefined) return failed ? SERVER_OPTIONS_UNAVAILABLE : 'Loading the servers…'
    if (options.length === 0) return 'This datacenter has no server: add one on its page first.'
    if (chosen !== undefined && address === null) return SERVER_HAS_NO_ADDRESS

    return moreThanListed({ options: listed, total: servers.total })
  }

  return (
    // A row of its own in the node's grid: the server, then the IP and port beside it.
    <div className="col-span-full flex flex-col gap-2">
      {failed ? <ErrorToast message={SERVER_OPTIONS_UNAVAILABLE} /> : null}
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-48">
          <SelectField
            key={servers?.total}
            label="Host"
            hint={hint()}
            error={errors.nodes?.[index]?.idServer?.message}
            // Whether a blank IP will do depends on the server: the IPs are checked again with it.
            {...register(`nodes.${index}.idServer`, { deps: `nodes.${index}.addresses` })}
          >
            <option value="">Choose a server</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </div>
        <AddressFields
          key={index}
          index={index}
          addSlot={addSlot}
          defaults={{ host: address ?? undefined, port: String(defaultNodePort(ENGINE_KEY[engine], nodeRole)) }}
        />
      </div>
    </div>
  )
}

/**
 * The server of a node, chosen among those of its datacenter, and on the same row the IP and port pairs it listens on. Keyed by the
 * datacenter: see `useNodeServers`.
 */
export const NodeServerFields = (props: NodeServerFieldsProps) => {
  const { control } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const idDatacenter = useWatch({ control, name: `nodes.${props.index}.idDatacenter` })

  return <ServerRow key={idDatacenter} idDatacenter={idDatacenter} {...props} />
}

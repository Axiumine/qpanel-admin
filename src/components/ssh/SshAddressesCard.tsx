import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { SetSshAddressesDocument } from '@/api/operations/adminResource/setSshAddresses'
import { SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconArrowDown, IconArrowUp, IconPen, IconPlus, IconTrash, IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { useSaveFailure } from '@/lib/useSaveFailure'
import { useSentSinceRead } from '@/lib/useSentSinceRead'
import { addressesSaveFailure } from '@/ssh/messages'
import type { SshAddress } from '@/ssh/outputs'
import {
  type AddressesFormInput,
  type AddressesFormValues,
  addressesSchema,
  EMPTY_ADDRESS,
  SSH_ADDRESSES_MAX
} from '@/ssh/schemas'

interface FormProps {
  initial: AddressesFormInput
  /** Saves the list and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: AddressesFormValues) => Promise<string | null>
}

const AddressesForm = ({ initial, onSave }: FormProps) => {
  const [failure, setFailure] = useSaveFailure()
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<AddressesFormInput, unknown, AddressesFormValues>({
    resolver: zodResolver(addressesSchema),
    defaultValues: initial
  })
  const { fields, append, move, remove } = useFieldArray({ control, name: 'addresses' })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div className="flex max-w-3xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        {fields.map((field, index) => {
          const number = String(index + 1)
          const problems = errors.addresses?.[index]

          return (
            <div
              key={field.id}
              role="group"
              aria-label={`Address ${number}`}
              className="flex flex-col gap-2 rounded-box border border-line p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{`Address ${number}`}</p>
                <div className="flex gap-2">
                  <IconButton
                    label={`Move address ${number} up`}
                    tooltip="Move up"
                    disabled={index === 0}
                    onClick={() => {
                      move(index, index - 1)
                    }}
                  >
                    <IconArrowUp />
                  </IconButton>
                  <IconButton
                    label={`Move address ${number} down`}
                    tooltip="Move down"
                    disabled={index === fields.length - 1}
                    onClick={() => {
                      move(index, index + 1)
                    }}
                  >
                    <IconArrowDown />
                  </IconButton>
                  <IconButton
                    variant="danger"
                    label={`Remove address ${number}`}
                    tooltip="Remove address"
                    onClick={() => {
                      remove(index)
                    }}
                  >
                    <IconTrash />
                  </IconButton>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                <TextField
                  label={`Label of address ${number}`}
                  autoComplete="off"
                  error={problems?.label?.message}
                  {...register(`addresses.${index}.label`)}
                />
                <TextField
                  label={`Host of address ${number}`}
                  autoComplete="off"
                  error={problems?.host?.message}
                  {...register(`addresses.${index}.host`)}
                />
                <TextField
                  label={`SSH port of address ${number}`}
                  inputMode="numeric"
                  autoComplete="off"
                  error={problems?.port?.message}
                  {...register(`addresses.${index}.port`)}
                />
              </div>
            </div>
          )
        })}
        <div>
          <IconButton
            label="Add address"
            disabled={fields.length >= SSH_ADDRESSES_MAX}
            onClick={() => {
              append(EMPTY_ADDRESS)
            }}
          >
            <IconPlus />
          </IconButton>
        </div>
      </div>
      <SaveButton label="Save other addresses" disabled={isSubmitting} />
    </form>
  )
}

interface SshAddressesCardProps {
  idServer: string
  addresses: readonly SshAddress[]
  /** Called after the list was written: the page asks the service for the server again. */
  onChanged: () => void
}

/**
 * The other addresses of a server besides the one of its SSH endpoint (a private network, a VPN, IPv6), in the order the admin gave them.
 * The whole list is edited and saved at once. The commands of a user can be written for any of them.
 */
export const SshAddressesCard = ({ idServer, addresses, onChanged }: SshAddressesCardProps) => {
  const client = useClient()
  const [editing, setEditing] = useState(false)
  const [sent, remember] = useSentSinceRead<typeof addresses, AddressesFormValues['addresses']>(addresses)

  const save = async ({ addresses: typed }: AddressesFormValues): Promise<string | null> => {
    const variables = { idServer, addresses: typed }
    const result = await client.mutation(SetSshAddressesDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.setSshAddresses === undefined) return addressesSaveFailure(result.error)

    remember(typed)
    setEditing(false)
    onChanged()
    return null
  }

  const initial = { addresses: (sent ?? addresses).map(({ label, host, port }) => ({ label, host, port: String(port) })) }

  return (
    <section aria-label="Other SSH addresses" className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Other SSH addresses</h2>
        <IconButton
          label={editing ? 'Cancel other addresses form' : 'Edit other addresses'}
          tooltip={editing ? 'Cancel' : 'Edit addresses'}
          onClick={() => {
            setEditing((open) => !open)
          }}
        >
          {editing ? <IconX /> : <IconPen />}
        </IconButton>
      </div>
      {editing ? (
        <AddressesForm initial={initial} onSave={save} />
      ) : addresses.length === 0 ? (
        <p className="text-sm text-ink-muted">No other address.</p>
      ) : (
        <ol aria-label="Addresses" className="flex list-inside list-decimal flex-col gap-1">
          {addresses.map(({ id, label, host, port }) => (
            <li key={id} className="text-sm break-words">
              <span className="font-semibold">{label}</span>{' '}
              <span className="ml-1 font-mono">{`${host.includes(':') ? `[${host}]` : host}:${String(port)}`}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

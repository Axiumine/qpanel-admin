import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { CheckboxField } from '@/components/ui/CheckboxField'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { Loading } from '@/components/ui/Loading'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { FREQUENCY_LABEL, INVOICE_FREQUENCIES } from '@/domains/frequency'
import { OPTIONS_UNAVAILABLE } from '@/domains/messages'
import type { Option, OptionsPage } from '@/domains/options'
import { moreThanListed, useClientOptions, useRegistrarOptions, withCurrent } from '@/domains/options'
import type { DomainFormInput, DomainFormValues } from '@/domains/schemas'
import { domainSchema, priceHint } from '@/domains/schemas'

export interface DomainFormProps {
  /** What the form starts with: the domain being edited, or the defaults of a new one. */
  initial: DomainFormInput
  /** The registrar and the holder a saved domain already has, so that they are offered even when the pickers' pages lack them. */
  current?: { readonly registrar: Option; readonly client: Option } | undefined
  submitLabel: string
  /** The link that leaves the form, back to the list or to the domain: it is drawn as an icon button, so it holds the cancel icon. */
  cancel: ReactElement
  /** Saves the domain and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: DomainFormValues) => Promise<string | null>
}

interface FieldsProps extends Omit<DomainFormProps, 'current'> {
  registrars: OptionsPage
  clients: OptionsPage
  currentRegistrar: Option | undefined
  currentClient: Option | undefined
}

const Fields = ({ initial, registrars, clients, currentRegistrar, currentClient, submitLabel, cancel, onSave }: FieldsProps) => {
  const [failure, setFailure] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<DomainFormInput, unknown, DomainFormValues>({ resolver: zodResolver(domainSchema), defaultValues: initial })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel domain form">
          {cancel}
        </IconButton>
      </FormCorner>
      <div className="flex flex-col gap-4">
        {failure === null ? null : <FormError message={failure} />}
        <TextField
          label="Name"
          autoComplete="off"
          hint="Such as example.com, or müller.de: it is saved in its xn-- form."
          error={errors.name?.message}
          {...register('name')}
        />
        <SelectField
          label="Registrar"
          hint={moreThanListed(registrars)}
          error={errors.idRegistrar?.message}
          {...register('idRegistrar')}
        >
          <option value="">Choose a registrar</option>
          {withCurrent(registrars, currentRegistrar).map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
        <SelectField label="Client" hint={moreThanListed(clients)} error={errors.idClient?.message} {...register('idClient')}>
          <option value="">Choose a client</option>
          {withCurrent(clients, currentClient).map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </SelectField>
        <TextField label="Expires on" type="date" error={errors.expiresOn?.message} {...register('expiresOn')} />
        <TextField
          label="Price (EUR)"
          autoComplete="off"
          inputMode="decimal"
          hint={priceHint()}
          error={errors.price?.message}
          {...register('price')}
        />
        <SelectField label="Invoiced" error={errors.invoiceFrequency?.message} {...register('invoiceFrequency')}>
          {INVOICE_FREQUENCIES.map((frequency) => (
            <option key={frequency} value={frequency}>
              {FREQUENCY_LABEL[frequency]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Days to pay"
          autoComplete="off"
          inputMode="numeric"
          hint="0 to 365 days from the invoice."
          error={errors.paymentTermsDays?.message}
          {...register('paymentTermsDays')}
        />
        <CheckboxField label="Renews automatically" {...register('autoRenew')} />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

/**
 * The domain form, for a new domain and for an existing one. It first reads the registrars and the clients its pickers offer: the
 * form is drawn once both are there, because a `<select>` that starts on a saved value needs its options in place when react-hook-form
 * sets it. The pickers list at most 100 each, and say so when there are more. Archived clients are not offered: an archived client
 * takes no new domain (a domain whose holder is archived keeps it, through `current`).
 */
export const DomainForm = ({ current, ...props }: DomainFormProps) => {
  const registrars = useRegistrarOptions()
  const clients = useClientOptions(false)

  if (registrars.failed || clients.failed) return <FormError message={OPTIONS_UNAVAILABLE} />

  if (registrars.page === undefined || clients.page === undefined)
    return <Loading label="Loading the registrars and the clients…" />

  return (
    <Fields
      {...props}
      registrars={registrars.page}
      clients={clients.page}
      currentRegistrar={current?.registrar}
      currentClient={current?.client}
    />
  )
}

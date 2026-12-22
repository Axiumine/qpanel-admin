import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useController, useForm } from 'react-hook-form'

import { CheckboxField } from '@/components/ui/CheckboxField'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { SearchPicker } from '@/components/ui/SearchPicker'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { FREQUENCY_LABEL, INVOICE_FREQUENCIES } from '@/domains/frequency'
import type { Option, OptionsQuery } from '@/domains/options'
import { useClientOptions, useRegistrarOptions } from '@/domains/options'
import type { DomainFormInput, DomainFormValues } from '@/domains/schemas'
import { domainSchema, priceHint } from '@/domains/schemas'
import { useSaveFailure } from '@/lib/useSaveFailure'

export interface DomainFormProps {
  /** What the form starts with: the domain being edited, or the defaults of a new one. */
  initial: DomainFormInput
  /** The registrar and the holder a saved domain already has: what their pickers show before anything is searched. */
  current?: { readonly registrar: Option; readonly client: Option } | undefined
  submitLabel: string
  /** The link that leaves the form, back to the list or to the domain: it is drawn as an icon button, so it holds the cancel icon. */
  cancel: ReactElement
  /** Saves the domain and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: DomainFormValues) => Promise<string | null>
}

/** An archived client takes no new domain, so the holder's picker leaves them out. */
const useHolderSearch = (term: string, paused: boolean): OptionsQuery => useClientOptions(false, term, paused)

/**
 * The domain form, for a new domain and for an existing one. The registrar and the holder are searched as the admin types
 * (`SearchPicker`); a domain whose holder is archived keeps it, through `current`.
 */
export const DomainForm = ({ initial, current, submitLabel, cancel, onSave }: DomainFormProps) => {
  const [failure, setFailure] = useSaveFailure()
  const [registrar, setRegistrar] = useState<Option | null>(current?.registrar ?? null)
  const [holder, setHolder] = useState<Option | null>(current?.client ?? null)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<DomainFormInput, unknown, DomainFormValues>({ resolver: zodResolver(domainSchema), defaultValues: initial })
  // Registered before the pickers: a refused send focuses the first refused field in the order of registration, and Name is first.
  const nameField = register('name')
  const {
    field: { ref: registrarRef, onBlur: onRegistrarBlur, onChange: onRegistrarChange }
  } = useController({ control, name: 'idRegistrar' })
  const {
    field: { ref: holderRef, onBlur: onHolderBlur, onChange: onHolderChange }
  } = useController({ control, name: 'idClient' })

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
          {...nameField}
        />
        <SearchPicker
          label="Registrar"
          selected={registrar}
          useSearch={useRegistrarOptions}
          onSelect={(option) => {
            setRegistrar(option)
            onRegistrarChange(option.id)
          }}
          onBlur={onRegistrarBlur}
          ref={registrarRef}
          error={errors.idRegistrar?.message}
        />
        <SearchPicker
          label="Client"
          selected={holder}
          useSearch={useHolderSearch}
          onSelect={(option) => {
            setHolder(option)
            onHolderChange(option.id)
          }}
          onBlur={onHolderBlur}
          ref={holderRef}
          error={errors.idClient?.message}
        />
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

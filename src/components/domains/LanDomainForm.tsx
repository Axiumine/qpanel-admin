import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useController, useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { SearchPicker } from '@/components/ui/SearchPicker'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { DOMAIN_EXISTS } from '@/domains/messages'
import type { Option, OptionsQuery } from '@/domains/options'
import { useClientOptions, withAll } from '@/domains/options'
import type { LanDomainFormInput, LanDomainFormValues } from '@/domains/schemas'
import { lanDomainSchema } from '@/domains/schemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

export interface LanDomainFormProps {
  /** What the form starts with: the website being edited, or an empty one. */
  initial: LanDomainFormInput
  /** The client a saved website already has: what its picker shows before anything is searched. */
  current?: Option | undefined
  submitLabel: string
  /** The link that leaves the form, back to the list or to the website: it is drawn as an icon button, so it holds the cancel icon. */
  cancel: ReactElement
  /** Saves the website and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: LanDomainFormValues) => Promise<string | null>
}

/** The picker's entry for a website of no client, which saves as none. */
const NO_CLIENT: Option = { id: '', label: 'No client' }

/** The clients that take a new website (no archived one), after the entry for none. */
const useHolderSearch = (term: string, paused: boolean): OptionsQuery =>
  withAll(useClientOptions(false, term, paused), term, NO_CLIENT)

/**
 * The form of a LAN website, for a new one and for an existing one: its name, the client it belongs to, if it belongs to one, and
 * notes. A name the service refuses as taken is said on the name field, the rest as `useSaveFailure` says it.
 */
export const LanDomainForm = ({ initial, current, submitLabel, cancel, onSave }: LanDomainFormProps) => {
  const [holder, setHolder] = useState<Option>(current ?? NO_CLIENT)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<LanDomainFormInput, unknown, LanDomainFormValues>({
    resolver: zodResolver(lanDomainSchema),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(DOMAIN_EXISTS, (error) => {
      setError('name', error)
    })
  )
  const {
    field: { onChange: onHolderChange }
  } = useController({ control, name: 'idClient' })

  const submit = handleSubmit(async (values) => {
    report(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel LAN website form">
          {cancel}
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <TextField
          label="Name"
          autoComplete="off"
          hint="A name on your own network, such as app.example.lan."
          error={errors.name?.message}
          {...register('name')}
        />
        <SearchPicker
          label="Client"
          selected={holder}
          useSearch={useHolderSearch}
          onSelect={(option) => {
            setHolder(option)
            onHolderChange(option.id)
          }}
        />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

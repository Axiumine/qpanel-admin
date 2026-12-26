import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DatacenterProviderOptionsDocument } from '@/api/operations/adminResource/datacenterProviderOptions'
import { GeoRegionField } from '@/components/datacenters/GeoRegionField'
import { ErrorToast } from '@/components/ui/ErrorToast'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { DATACENTER_NAME_TAKEN } from '@/datacenters/messages'
import { PROVIDER_OPTIONS_UNAVAILABLE } from '@/datacenters/providerMessages'
import type { DatacenterFormInput, DatacenterFormValues } from '@/datacenters/schemas'
import { datacenterSchema } from '@/datacenters/schemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

export interface DatacenterFormProps {
  /** What the form starts with: the datacenter being edited, or the empty form of a new one. */
  initial: DatacenterFormInput
  /** The provider the datacenter has: offered before the list is read, and when the list does not reach it. */
  currentProvider: { readonly id: string; readonly name: string } | null
  submitLabel: string
  /** The link that leaves the form, holding its icon: back to where the form was opened from. */
  cancel: ReactElement
  /** Saves the datacenter and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: DatacenterFormValues) => Promise<string | null>
}

/** The datacenter form, for a new datacenter and for an existing one: a name, who runs it, where it is (a region, a GEO Region or both), a note. */
export const DatacenterForm = ({ initial, currentProvider, submitLabel, cancel, onSave }: DatacenterFormProps) => {
  const [{ data, error }] = useQuery({
    query: DatacenterProviderOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const listed = data?.datacenterProviders.items ?? []
  const providers =
    currentProvider === null || listed.some(({ id }) => id === currentProvider.id) ? listed : [currentProvider, ...listed]

  const {
    register,
    control,
    clearErrors,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<DatacenterFormInput, unknown, DatacenterFormValues>({
    resolver: zodResolver(datacenterSchema),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(DATACENTER_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    report(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel datacenter form">
          {cancel}
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        {error === undefined ? null : <ErrorToast message={PROVIDER_OPTIONS_UNAVAILABLE} cause={error} />}
        <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <SelectField
          label="Provider"
          hint={error === undefined ? 'Optional. The list is kept in Settings.' : PROVIDER_OPTIONS_UNAVAILABLE}
          {...register('idDatacenterProvider')}
        >
          <option value="">None</option>
          {providers.map((provider) => (
            <option key={provider.id} value={provider.id}>
              {provider.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Region"
          autoComplete="off"
          hint="Where it is: fsn1, Milan, rack 3. Optional when a GEO Region is chosen."
          error={errors.region?.message}
          {...register('region')}
        />
        <Controller
          control={control}
          name="geoRegion"
          render={({ field }) => (
            <GeoRegionField
              value={field.value}
              onChange={(place) => {
                field.onChange(place)
                // The missing-region refusal is told on the region field, which this choice answers.
                if (place !== null) clearErrors('region')
              }}
            />
          )}
        />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { GeoRegionField } from '@/components/datacenters/GeoRegionField'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import type { DatacenterFormInput, DatacenterFormValues } from '@/datacenters/schemas'
import { datacenterSchema } from '@/datacenters/schemas'
import { useSaveFailure } from '@/lib/useSaveFailure'

export interface DatacenterFormProps {
  /** What the form starts with: the datacenter being edited, or the empty form of a new one. */
  initial: DatacenterFormInput
  submitLabel: string
  /** The link that leaves the form, holding its icon: back to where the form was opened from. */
  cancel: ReactElement
  /** Saves the datacenter and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: DatacenterFormValues) => Promise<string | null>
}

/** The datacenter form, for a new datacenter and for an existing one: a name, who runs it, where it is (a region, a GEO Region or both), a note. */
export const DatacenterForm = ({ initial, submitLabel, cancel, onSave }: DatacenterFormProps) => {
  const [failure, setFailure] = useSaveFailure()

  const {
    register,
    control,
    clearErrors,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<DatacenterFormInput, unknown, DatacenterFormValues>({
    resolver: zodResolver(datacenterSchema),
    defaultValues: initial
  })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel datacenter form">
          {cancel}
        </IconButton>
      </FormCorner>
      <div className="flex flex-col gap-4">
        {failure === null ? null : <FormError message={failure} />}
        <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Provider"
          autoComplete="off"
          hint="Optional. Who runs it: Hetzner, OVH, the agency itself."
          error={errors.provider?.message}
          {...register('provider')}
        />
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

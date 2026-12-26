import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { useFieldArray } from 'react-hook-form'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { IsoImageOptionsDocument } from '@/api/operations/adminResource/isoImageOptions'
import { ServerGpuFields } from '@/components/servers/ServerGpuFields'
import { Button } from '@/components/ui/Button'
import { ErrorToast } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { ISO_IMAGE_OPTIONS_UNAVAILABLE } from '@/isoImages/messages'
import {
  CURRENCIES,
  DISK_TECHNOLOGIES,
  DISK_TECHNOLOGY_LABEL,
  RENEWAL_MONTHS,
  renewalText,
  SERVER_DISKS_MAX
} from '@/servers/hardware'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'

interface ServerHardwareFieldsProps {
  control: Control<ServerFormInput, unknown, ServerFormValues>
  register: UseFormRegister<ServerFormInput>
  errors: FieldErrors<ServerFormInput>
  /** The ISO image the server has: offered before the list is read, and when the list does not reach it. */
  current: { readonly id: string; readonly name: string } | null
  /** The GPUs the server has, for the same reason (`ServerGpuFields`). */
  currentGpus: readonly { readonly idGpu: string; readonly name: string }[]
}

/** The part of the server form about the machine and its cost: CPUs, RAM, disks, GPUs, price, renewal and ISO image. */
export const ServerHardwareFields = ({ control, register, errors, current, currentGpus }: ServerHardwareFieldsProps) => {
  const disks = useFieldArray({ control, name: 'disks' })
  const [{ data, error }] = useQuery({
    query: IsoImageOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const listed = data?.isoImages.items ?? []
  const images = current === null || listed.some(({ id }) => id === current.id) ? listed : [current, ...listed]

  return (
    <>
      <TextField
        label="CPUs"
        inputMode="numeric"
        autoComplete="off"
        error={errors.cpuCount?.message}
        {...register('cpuCount')}
      />
      <TextField label="RAM (GB)" inputMode="numeric" autoComplete="off" error={errors.ramGb?.message} {...register('ramGb')} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Disks</legend>
        {disks.fields.map((disk, index) => (
          <div key={disk.id} className="flex items-start gap-2">
            <TextField
              label={`Disk ${String(index + 1)} size (GB)`}
              inputMode="numeric"
              autoComplete="off"
              error={errors.disks?.[index]?.sizeGb?.message}
              {...register(`disks.${index}.sizeGb`)}
            />
            <SelectField label={`Disk ${String(index + 1)} technology`} {...register(`disks.${index}.technology`)}>
              {DISK_TECHNOLOGIES.map((technology) => (
                <option key={technology} value={technology}>
                  {DISK_TECHNOLOGY_LABEL[technology]}
                </option>
              ))}
            </SelectField>
            <div className="pt-6">
              <IconButton
                variant="danger"
                label={`Remove disk ${String(index + 1)}`}
                onClick={() => {
                  disks.remove(index)
                }}
              >
                <IconTrash />
              </IconButton>
            </div>
          </div>
        ))}
        {disks.fields.length >= SERVER_DISKS_MAX ? null : (
          <div>
            <Button
              type="button"
              onClick={() => {
                disks.append({ sizeGb: '', technology: 'NVME' })
              }}
            >
              <IconPlus />
              Add disk
            </Button>
          </div>
        )}
      </fieldset>

      <ServerGpuFields control={control} register={register} errors={errors} current={currentGpus} />

      <TextField
        label="Monthly price"
        inputMode="decimal"
        autoComplete="off"
        error={errors.monthlyPrice?.message}
        {...register('monthlyPrice')}
      />
      <SelectField label="Price currency" {...register('monthlyPriceCurrency')}>
        {CURRENCIES.map((currency) => (
          <option key={currency} value={currency}>
            {currency}
          </option>
        ))}
      </SelectField>
      <SelectField label="Renewed" {...register('renewalMonths')}>
        <option value="">Not set</option>
        {RENEWAL_MONTHS.map((months) => (
          <option key={months} value={months}>
            {renewalText(Number(months))}
          </option>
        ))}
      </SelectField>
      <TextField
        label="Renewal date"
        type="date"
        hint="Optional: any day it renews. Monthly and yearly renewals are counted from it."
        error={errors.renewalDate?.message}
        {...register('renewalDate')}
      />

      {error === undefined ? null : <ErrorToast message={ISO_IMAGE_OPTIONS_UNAVAILABLE} cause={error} />}
      <SelectField
        label="ISO image"
        hint={error === undefined ? 'The list is kept in Settings.' : ISO_IMAGE_OPTIONS_UNAVAILABLE}
        {...register('idIsoImage')}
      >
        <option value="">None</option>
        {images.map((image) => (
          <option key={image.id} value={image.id}>
            {image.name}
          </option>
        ))}
      </SelectField>
    </>
  )
}

import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { useFieldArray, useWatch } from 'react-hook-form'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { IsoImageOptionsDocument } from '@/api/operations/adminResource/isoImageOptions'
import { ServerDiskRows } from '@/components/servers/ServerDiskRows'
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
  RAID_KIND_LABEL,
  RAID_KINDS,
  RAID_LEVEL_LABEL,
  RAID_LEVELS,
  RENEWAL_MONTHS,
  renewalText,
  SERVER_DISKS_MAX,
  SERVER_RAID_GROUPS_MAX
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

/** The part of the server form about the machine and its cost: CPUs, RAM, disks, RAID groups, GPUs, price, renewal and ISO image. */
export const ServerHardwareFields = ({ control, register, errors, current, currentGpus }: ServerHardwareFieldsProps) => {
  const disks = useWatch({ control, name: 'disks' })
  const groups = useFieldArray({ control, name: 'raidGroups' })
  // The disks of all the groups count against one limit, whichever group takes the next one.
  const grouped = useWatch({ control, name: 'raidGroups' }).reduce((sum, group) => sum + group.disks.length, 0)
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
        <legend className="mb-1 text-sm font-medium">Disks in no RAID group</legend>
        <ServerDiskRows
          control={control}
          register={register}
          errors={errors.disks}
          name="disks"
          diskName={(number) => `Disk ${String(number)}`}
          removeName={(number) => `Remove disk ${String(number)}`}
          addText="Add disk"
          canAdd={disks.length < SERVER_DISKS_MAX}
        />
      </fieldset>

      {groups.fields.map((group, index) => {
        const number = String(index + 1)

        return (
          // The place is part of the key: a group that moves up reads its own list of disks again.
          <fieldset key={`${group.id}-${number}`} className="flex flex-col gap-2 rounded-box border border-line p-3">
            <legend className="px-1 text-sm font-medium">RAID group {number}</legend>
            <div className="flex items-start gap-2">
              <SelectField label={`Group ${number} type`} {...register(`raidGroups.${index}.kind`)}>
                {RAID_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {RAID_KIND_LABEL[kind]}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label={`Group ${number} level`}
                error={errors.raidGroups?.[index]?.level?.message}
                {...register(`raidGroups.${index}.level`)}
              >
                {RAID_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {RAID_LEVEL_LABEL[level]}
                  </option>
                ))}
              </SelectField>
              <div className="pt-6">
                <IconButton
                  variant="danger"
                  label={`Remove RAID group ${number}`}
                  onClick={() => {
                    groups.remove(index)
                  }}
                >
                  <IconTrash />
                </IconButton>
              </div>
            </div>
            <ServerDiskRows
              control={control}
              register={register}
              errors={errors.raidGroups?.[index]?.disks}
              name={`raidGroups.${index}.disks`}
              diskName={(disk) => `Group ${number} disk ${String(disk)}`}
              removeName={(disk) => `Remove disk ${String(disk)} of group ${number}`}
              addText={`Add disk to group ${number}`}
              canAdd={grouped < SERVER_DISKS_MAX}
            />
          </fieldset>
        )
      })}
      {groups.fields.length < SERVER_RAID_GROUPS_MAX && grouped + 2 <= SERVER_DISKS_MAX ? (
        <div>
          <Button
            type="button"
            onClick={() => {
              // A mirror of two disks: the smallest group there is.
              groups.append({
                kind: 'HARDWARE',
                level: 'RAID1',
                disks: [
                  { sizeGb: '', technology: 'NVME' },
                  { sizeGb: '', technology: 'NVME' }
                ]
              })
            }}
          >
            <IconPlus />
            Add RAID group
          </Button>
        </div>
      ) : null}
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

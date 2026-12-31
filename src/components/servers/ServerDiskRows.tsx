import type { Control, UseFormRegister } from 'react-hook-form'
import { useFieldArray, useWatch } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { DISK_TECHNOLOGIES, DISK_TECHNOLOGY_LABEL, EMPTY_DISK, NVME_GENS, SATA_SPEEDS_MBPS, speedText } from '@/servers/hardware'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'

/** What is refused of the disks of one list, by place. */
export interface DiskErrors {
  readonly [index: number]:
    | {
        readonly sizeGb?: { readonly message?: string | undefined } | undefined
        readonly model?: { readonly message?: string | undefined } | undefined
      }
    | undefined
}

interface ServerDiskRowsProps {
  control: Control<ServerFormInput, unknown, ServerFormValues>
  register: UseFormRegister<ServerFormInput>
  errors: DiskErrors | undefined
  /** Which list of the form these disks are: those in no RAID group, or those of one group. */
  name: 'disks' | `raidGroups.${number}.disks`
  /** What a disk is called, by its number from 1: `Disk 2`, `Group 1 disk 2`. */
  diskName: (number: number) => string
  /** What its remove button says. */
  removeName: (number: number) => string
  addText: string
  /** False once no further disk is taken. */
  canAdd: boolean
}

/** The rows of one list of disks, each a size, a technology, what that technology says and a model, and the button that adds one. */
export const ServerDiskRows = ({
  control,
  register,
  errors,
  name,
  diskName,
  removeName,
  addText,
  canAdd
}: ServerDiskRowsProps) => {
  const disks = useFieldArray({ control, name })
  const typed = useWatch({ control, name })

  return (
    <>
      {disks.fields.map((disk, index) => (
        <div key={disk.id} className="flex flex-wrap items-start gap-2">
          <TextField
            label={`${diskName(index + 1)} size (GB)`}
            inputMode="numeric"
            autoComplete="off"
            error={errors?.[index]?.sizeGb?.message}
            {...register(`${name}.${index}.sizeGb`)}
          />
          <SelectField label={`${diskName(index + 1)} technology`} {...register(`${name}.${index}.technology`)}>
            {DISK_TECHNOLOGIES.map((technology) => (
              <option key={technology} value={technology}>
                {DISK_TECHNOLOGY_LABEL[technology]}
              </option>
            ))}
          </SelectField>
          {typed[index]?.technology === 'NVME' ? (
            <SelectField label={`${diskName(index + 1)} PCIe Gen`} {...register(`${name}.${index}.nvmeGen`)}>
              <option value="">Not set</option>
              {NVME_GENS.map((gen) => (
                <option key={gen} value={gen}>
                  Gen {gen}
                </option>
              ))}
            </SelectField>
          ) : null}
          {typed[index]?.technology === 'SATA' ? (
            <SelectField label={`${diskName(index + 1)} SATA speed`} {...register(`${name}.${index}.sataSpeedMbps`)}>
              <option value="">Not set</option>
              {SATA_SPEEDS_MBPS.map((speed) => (
                <option key={speed} value={speed}>
                  {speedText(Number(speed))}
                </option>
              ))}
            </SelectField>
          ) : null}
          <TextField
            label={`${diskName(index + 1)} model`}
            autoComplete="off"
            error={errors?.[index]?.model?.message}
            {...register(`${name}.${index}.model`)}
          />
          <div className="pt-6">
            <IconButton
              variant="danger"
              label={removeName(index + 1)}
              onClick={() => {
                disks.remove(index)
              }}
            >
              <IconTrash />
            </IconButton>
          </div>
        </div>
      ))}
      {canAdd ? (
        <div>
          <Button
            type="button"
            onClick={() => {
              disks.append(EMPTY_DISK)
            }}
          >
            <IconPlus />
            {addText}
          </Button>
        </div>
      ) : null}
    </>
  )
}

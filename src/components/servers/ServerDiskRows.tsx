import type { Control, UseFormRegister } from 'react-hook-form'
import { useFieldArray } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { DISK_TECHNOLOGIES, DISK_TECHNOLOGY_LABEL } from '@/servers/hardware'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'

/** What is refused of the disks of one list, by place. */
export interface DiskErrors {
  readonly [index: number]: { readonly sizeGb?: { readonly message?: string | undefined } | undefined } | undefined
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

/** The rows of one list of disks, each a size and a technology, and the button that adds one. */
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

  return (
    <>
      {disks.fields.map((disk, index) => (
        <div key={disk.id} className="flex items-start gap-2">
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
              disks.append({ sizeGb: '', technology: 'NVME' })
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

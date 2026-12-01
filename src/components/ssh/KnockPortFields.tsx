import { KNOCK_MAX_PORTS } from '@thedoctorweb_agency/qpanel-common/catalogues/ssh'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { IconButton } from '@/components/ui/IconButton'
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import type { EndpointFormInput } from '@/ssh/schemas'
import { PROTOCOLS } from '@/ssh/schemas'

interface KnockPortFieldsProps {
  /** Which sequence: its field name, its title, and the words that name a port of it ("knock", "closing"). */
  name: 'knockSequence' | 'knockCloseSequence'
  title: string
  word: string
  hint: string
  /** The rows of the field array, in order: only their ids are read. */
  rows: readonly { readonly id: string }[]
  register: UseFormRegister<EndpointFormInput>
  errors: FieldErrors<EndpointFormInput>
  onAdd: () => void
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
}

/** The ports of one knock sequence, in the order they are knocked: each with its protocol, moved up or down, or removed. */
export const KnockPortFields = ({
  name,
  title,
  word,
  hint,
  rows,
  register,
  errors,
  onAdd,
  onMove,
  onRemove
}: KnockPortFieldsProps) => (
  <fieldset className="flex flex-col gap-2">
    <legend className="text-sm font-medium">{title}</legend>
    <p className="text-xs text-ink-muted">{hint}</p>
    {rows.map((row, index) => {
      const number = String(index + 1)
      const problems: { port?: { message?: string } } = errors[name]?.[index] ?? {}

      return (
        <div key={row.id} className="flex flex-wrap items-start gap-2">
          <TextField
            label={`Port of ${word} ${number}`}
            inputMode="numeric"
            autoComplete="off"
            error={problems.port?.message}
            {...register(`${name}.${index}.port`)}
          />
          <SelectField label={`Protocol of ${word} ${number}`} {...register(`${name}.${index}.protocol`)}>
            {PROTOCOLS.map((protocol) => (
              <option key={protocol} value={protocol}>
                {protocol}
              </option>
            ))}
          </SelectField>
          <div className="mt-6 flex gap-2">
            <IconButton
              label={`Move ${word} ${number} up`}
              tooltip="Move up"
              disabled={index === 0}
              onClick={() => {
                onMove(index, index - 1)
              }}
            >
              <IconArrowUp />
            </IconButton>
            <IconButton
              label={`Move ${word} ${number} down`}
              tooltip="Move down"
              disabled={index === rows.length - 1}
              onClick={() => {
                onMove(index, index + 1)
              }}
            >
              <IconArrowDown />
            </IconButton>
            <IconButton
              variant="danger"
              label={`Remove ${word} ${number}`}
              tooltip="Remove port"
              onClick={() => {
                onRemove(index)
              }}
            >
              <IconTrash />
            </IconButton>
          </div>
        </div>
      )
    })}
    <div>
      <IconButton label={`Add ${word} port`} disabled={rows.length >= KNOCK_MAX_PORTS} onClick={onAdd}>
        <IconPlus />
      </IconButton>
    </div>
  </fieldset>
)

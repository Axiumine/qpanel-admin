import type { UseFieldArrayReturn } from 'react-hook-form'
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form'

import { FieldRowAction } from '@/components/ui/FieldRowAction'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { SwitchField } from '@/components/ui/SwitchField'
import { TextField } from '@/components/ui/TextField'
import { defaultParamValue, EMPTY_PARAM } from '@/instances/form'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'

const TYPE_LABEL = { text: 'Text', number: 'Number', boolean: 'Yes or no' } as const

interface ParamRowProps {
  index: number
  onRemove: () => void
}

/** One parameter: its key, what its value is, and the value (a text or a number is typed, a yes or no is chosen). */
const ParamRow = ({ index, onRemove }: ParamRowProps) => {
  const {
    register,
    control,
    setValue,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const type = useWatch({ control, name: `params.${index}.type` })
  const number = String(index + 1)
  const problems = errors.params?.[index]

  return (
    <div role="group" aria-label={`Parameter ${number}`} className="flex flex-wrap items-start gap-3">
      <TextField
        label={`Parameter ${number} key`}
        autoComplete="off"
        error={problems?.key?.message}
        {...register(`params.${index}.key`)}
      />
      <SelectField
        label={`Parameter ${number} type`}
        {...register(`params.${index}.type`, {
          onChange: (event: { target: { value: string } }) => {
            setValue(`params.${index}.value`, defaultParamValue(event.target.value))
          }
        })}
      >
        <option value="text">{TYPE_LABEL.text}</option>
        <option value="number">{TYPE_LABEL.number}</option>
        <option value="boolean">{TYPE_LABEL.boolean}</option>
      </SelectField>
      {type === 'boolean' ? (
        <SelectField label={`Parameter ${number} value`} {...register(`params.${index}.value`)}>
          <option value="false">No</option>
          <option value="true">Yes</option>
        </SelectField>
      ) : (
        <TextField
          label={`Parameter ${number} value`}
          autoComplete="off"
          error={problems?.value?.message}
          {...register(`params.${index}.value`)}
        />
      )}
      <FieldRowAction>
        <IconButton variant="danger" label={`Remove parameter ${number}`} tooltip="Remove parameter" onClick={onRemove}>
          <IconTrash />
        </IconButton>
      </FieldRowAction>
    </div>
  )
}

/** The one parameter that has a box of its own: MySQL's, read by the connection builders only when it is the boolean `true`. */
const PARTIAL_REVOKES = 'partialRevokes'

/**
 * The switch of `partialRevokes`. It is a view on the rows, not a field of its own: on, the parameters hold the key with "Yes";
 * off, they do not hold it, which is the default.
 */
const PartialRevokes = ({ params }: { params: UseFieldArrayReturn<InstanceFormInput, 'params'> }) => {
  const { control } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const rows = useWatch({ control, name: 'params' })
  const index = rows.findIndex((row) => row.key.trim() === PARTIAL_REVOKES)
  const found = rows[index]
  const ticked = found?.type === 'boolean' && found.value === 'true'

  const change = (checked: boolean) => {
    const row = { key: PARTIAL_REVOKES, type: 'boolean', value: 'true' } as const

    if (!checked) params.remove(index)
    else if (index === -1) params.append(row, { shouldFocus: false })
    else params.update(index, row)
  }

  return (
    <div className="flex flex-col gap-1">
      <SwitchField
        label="MySQL partial revokes"
        checked={ticked}
        onChange={(event) => {
          change(event.target.checked)
        }}
      />
      <p className="text-xs text-ink-muted">
        Turn it on when the server runs with partial_revokes on: the generated GRANT statements then keep _ and % in a database
        name as they are.
      </p>
    </div>
  )
}

/**
 * The connection options an instance's connection strings carry (`params`): a flat list of keys with a text, a number or a yes-or-no
 * value. Never a password or a key: those belong to the management accounts, which are encrypted. Changing a row's type empties its
 * value (a yes or no starts on "No"), so that a text typed before is never read as the other kind.
 */
export const ParamFields = () => {
  const {
    control,
    formState: { errors }
  } = useFormContext<InstanceFormInput, unknown, InstanceFormValues>()
  const params = useFieldArray({ control, name: 'params' })
  const engine = useWatch({ control, name: 'engine' })

  return (
    <section
      aria-label="Parameters"
      className="flex flex-col gap-3"
      data-invalid={errors.params?.root?.message === undefined ? undefined : ''}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Parameters</h2>
        <IconButton
          label="Add parameter"
          onClick={() => {
            params.append(EMPTY_PARAM)
          }}
        >
          <IconPlus />
        </IconButton>
      </div>
      <p className="text-sm text-ink-muted">Connection options such as authSource or maxPoolSize. Never put a password here.</p>
      {errors.params?.root?.message === undefined ? null : (
        <p role="alert" className="text-sm text-danger">
          {errors.params.root.message}
        </p>
      )}
      {engine === 'MYSQL' ? <PartialRevokes params={params} /> : null}
      {params.fields.map((field, index) => (
        <ParamRow
          key={field.id}
          index={index}
          onRemove={() => {
            params.remove(index)
          }}
        />
      ))}
    </section>
  )
}

import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { useFieldArray } from 'react-hook-form'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { GpusDocument } from '@/api/operations/adminResource/gpus'
import { Button } from '@/components/ui/Button'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { GPU_OPTIONS_UNAVAILABLE } from '@/gpus/messages'
import { SERVER_GPU_MODELS_MAX } from '@/servers/hardware'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'

interface ServerGpuFieldsProps {
  control: Control<ServerFormInput, unknown, ServerFormValues>
  register: UseFormRegister<ServerFormInput>
  errors: FieldErrors<ServerFormInput>
  /** The GPUs the server has: their models are offered before the list is read, and when the list does not reach them. */
  current: readonly { readonly idGpu: string; readonly name: string }[]
}

/** The part of the server form about its GPUs: a row for each model, with how many of it. */
export const ServerGpuFields = ({ control, register, errors, current }: ServerGpuFieldsProps) => {
  const gpus = useFieldArray({ control, name: 'gpus' })
  const [{ data, error }] = useQuery({
    query: GpusDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const listed = data?.gpus.items ?? []
  const unlisted = current.filter(({ idGpu }) => !listed.some(({ id }) => id === idGpu))
  const models = [...unlisted.map(({ idGpu, name }) => ({ id: idGpu, name })), ...listed]

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">GPUs</legend>
      <p className="text-xs text-ink-muted">The models are kept in Settings.</p>
      {error === undefined ? null : <ContentError message={GPU_OPTIONS_UNAVAILABLE} cause={error} />}
      {gpus.fields.map((gpu, index) => (
        <div key={gpu.id} className="flex items-start gap-2">
          <SelectField
            label={`GPU ${String(index + 1)} model`}
            error={errors.gpus?.[index]?.idGpu?.message}
            {...register(`gpus.${index}.idGpu`)}
          >
            <option value="">Choose a model</option>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label={`GPU ${String(index + 1)} quantity`}
            inputMode="numeric"
            autoComplete="off"
            error={errors.gpus?.[index]?.quantity?.message}
            {...register(`gpus.${index}.quantity`)}
          />
          <div className="pt-6">
            <IconButton
              variant="danger"
              label={`Remove GPU ${String(index + 1)}`}
              onClick={() => {
                gpus.remove(index)
              }}
            >
              <IconTrash />
            </IconButton>
          </div>
        </div>
      ))}
      {gpus.fields.length >= SERVER_GPU_MODELS_MAX ? null : (
        <div>
          <Button
            type="button"
            onClick={() => {
              gpus.append({ idGpu: '', quantity: '1' })
            }}
          >
            <IconPlus />
            Add GPU
          </Button>
        </div>
      )}
    </fieldset>
  )
}

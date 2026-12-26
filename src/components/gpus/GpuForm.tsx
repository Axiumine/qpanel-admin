import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { GPU_NAME_TAKEN } from '@/gpus/messages'
import type { GpuFormValues } from '@/gpus/schemas'
import { gpuSchema } from '@/gpus/schemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

interface GpuFormProps {
  /** The name the form starts with: the model's, or a blank one for a new model. */
  initial: string
  submitLabel: string
  /** Saves the model and answers why it could not, or `null` when it worked. */
  onSave: (values: GpuFormValues) => Promise<string | null>
  onCancel: () => void
}

/** The form of a GPU model, for a new one and for an existing one: its name. */
export const GpuForm = ({ initial, submitLabel, onSave, onCancel }: GpuFormProps) => {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<GpuFormValues>({ resolver: zodResolver(gpuSchema), defaultValues: { name: initial } })
  const report = useSaveFailure(
    takenField(GPU_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    report(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel GPU model form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <TextField label="GPU model name" autoComplete="off" error={errors.name?.message} {...register('name')} />
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

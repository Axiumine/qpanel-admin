import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconField } from '@/components/ui/IconField'
import { IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { ISO_IMAGE_NAME_TAKEN } from '@/isoImages/messages'
import type { IsoImageFormValues } from '@/isoImages/schemas'
import { isoImageSchema } from '@/isoImages/schemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import type { IconChange } from '@/registrars/iconChange'
import { useIconChoice } from '@/registrars/useIconChoice'

interface IsoImageFormProps {
  initial: { readonly name: string; readonly imageDataUrl: string | null }
  submitLabel: string
  /** Saves the image and answers why it could not, or `null` when it worked. */
  onSave: (values: IsoImageFormValues, icon: IconChange) => Promise<string | null>
  onCancel: () => void
}

/** The form of an ISO image, for a new one and for an existing one: a name and an icon. */
export const IsoImageForm = ({ initial, submitLabel, onSave, onCancel }: IsoImageFormProps) => {
  const { icon, error, preparing, choose, remove } = useIconChoice()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<IsoImageFormValues>({ resolver: zodResolver(isoImageSchema), defaultValues: { name: initial.name } })
  const report = useSaveFailure(
    takenField(ISO_IMAGE_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    report(await onSave(values, icon))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel ISO image form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <TextField label="ISO image name" autoComplete="off" error={errors.name?.message} {...register('name')} />
      <IconField icon={icon} saved={initial.imageDataUrl} error={error} onChoose={choose} onRemove={remove} />
      <SaveButton label={submitLabel} disabled={isSubmitting || preparing} />
    </form>
  )
}

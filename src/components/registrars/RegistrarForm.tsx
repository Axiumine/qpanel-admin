import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconField } from '@/components/ui/IconField'
import { IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import type { IconChange } from '@/registrars/iconChange'
import { REGISTRAR_NAME_TAKEN } from '@/registrars/messages'
import type { RegistrarFormInput, RegistrarFormValues } from '@/registrars/schemas'
import { registrarSchema } from '@/registrars/schemas'
import { useIconChoice } from '@/registrars/useIconChoice'

export interface RegistrarFormProps {
  /** What the form starts with: the registrar being edited, or nothing for a new one. */
  initial: { readonly name: string; readonly websiteUrl: string; readonly iconDataUrl: string | null }
  submitLabel: string
  /** Saves the registrar and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: RegistrarFormValues, icon: IconChange) => Promise<string | null>
}

/**
 * The registrar form, for a new registrar and for an existing one.
 *
 * The icon is not a form field (`useIconChoice`); until a chosen file is ready the form cannot be saved.
 */
export const RegistrarForm = ({ initial, submitLabel, onSave }: RegistrarFormProps) => {
  const { icon, error: iconError, preparing, choose, remove } = useIconChoice()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<RegistrarFormInput, unknown, RegistrarFormValues>({
    resolver: zodResolver(registrarSchema),
    defaultValues: { name: initial.name, websiteUrl: initial.websiteUrl }
  })
  const report = useSaveFailure(
    takenField(REGISTRAR_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    report(await onSave(values, icon))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel registrar form">
          <Link to="/settings/registrars">
            <IconX />
          </Link>
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Website"
          type="url"
          autoComplete="off"
          hint="Optional. An address that starts with http:// or https://."
          error={errors.websiteUrl?.message}
          {...register('websiteUrl')}
        />
        <IconField icon={icon} saved={initial.iconDataUrl} error={iconError} onChoose={choose} onRemove={remove} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting || preparing} />
    </form>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { useSaveFailure } from '@/lib/useSaveFailure'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'
import { serverSchema } from '@/servers/schemas'

interface ServerFormProps {
  /** What the form starts with: the server being edited, or an empty one. */
  initial: ServerFormInput
  submitLabel: string
  /** Saves the server and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: ServerFormValues) => Promise<string | null>
  onCancel: () => void
}

/** The form of a server, for a new one and for an existing one: a name and a note. Its datacenter is the page's. */
export const ServerForm = ({ initial, submitLabel, onSave, onCancel }: ServerFormProps) => {
  const [failure, setFailure] = useSaveFailure()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ServerFormInput, unknown, ServerFormValues>({ resolver: zodResolver(serverSchema), defaultValues: initial })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel server form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="flex max-w-xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        <TextField label="Server name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextareaField label="Server notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

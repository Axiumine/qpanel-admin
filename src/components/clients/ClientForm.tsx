import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { CLIENT_FIELD_GROUPS } from '@/clients/fields'
import type { ClientFormInput, ClientFormValues } from '@/clients/schemas'
import { clientSchema } from '@/clients/schemas'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { TextField } from '@/components/ui/TextField'

export interface ClientFormProps {
  /** What the form starts with: the client being edited, or every field empty for a new one. */
  initial: ClientFormInput
  submitLabel: string
  /** The link that leaves the form, back to the list or to the client: it is drawn as an icon button, so it holds the cancel icon. */
  cancel: ReactElement
  /** Saves the client and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: ClientFormValues) => Promise<string | null>
}

/**
 * The client form, for a new client and for an existing one: every field of the service's `ClientInput`, in four groups (identity,
 * address, contacts, billing), rendered from `CLIENT_FIELD_GROUPS`.
 *
 * Every input has `autoComplete="off"`. This is a back office: the browser's idea of "email" is the admin's own, and a form that
 * offered it for a client's would fill it in for them.
 */
export const ClientForm = ({ initial, submitLabel, cancel, onSave }: ClientFormProps) => {
  const [failure, setFailure] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<ClientFormInput, unknown, ClientFormValues>({ resolver: zodResolver(clientSchema), defaultValues: initial })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-4">
      <FormCorner>
        <IconButton asChild label="Cancel client form">
          {cancel}
        </IconButton>
      </FormCorner>
      <div className="flex flex-col gap-6">
        {failure === null ? null : <FormError message={failure} />}
        {CLIENT_FIELD_GROUPS.map((group) => (
          <fieldset key={group.title} className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
            <legend className="px-2 text-lg font-semibold">{group.title}</legend>
            {group.fields.map((field) => (
              <TextField
                key={field.name}
                label={field.label}
                hint={field.hint}
                type={field.type}
                autoComplete="off"
                error={errors[field.name]?.message}
                {...register(field.name)}
              />
            ))}
          </fieldset>
        ))}
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

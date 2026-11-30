import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconSave, IconX } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { ENVIRONMENT_LABEL, ENVIRONMENTS } from '@/domains/environment'
import type { SubdomainFormInput, SubdomainFormValues } from '@/domains/schemas'
import { subdomainSchema } from '@/domains/schemas'

interface SubdomainFormProps {
  /** The domain's name in its A-label form: the label is checked against it, the FQDN being at most 253 characters. */
  domainName: string
  /** What the form starts with: the subdomain being edited, or an empty one. */
  initial: SubdomainFormInput
  submitLabel: string
  /** Saves the subdomain and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: SubdomainFormValues) => Promise<string | null>
  onCancel: () => void
}

/** The form of a subdomain, for a new one and for an existing one: the label, where it runs, a note. */
export const SubdomainForm = ({ domainName, initial, submitLabel, onSave, onCancel }: SubdomainFormProps) => {
  const [failure, setFailure] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<SubdomainFormInput, unknown, SubdomainFormValues>({
    resolver: zodResolver(subdomainSchema(domainName)),
    defaultValues: initial
  })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <TextField
        label="Label"
        autoComplete="off"
        hint="Such as staging or api.staging: the name of the domain follows it."
        error={errors.label?.message}
        {...register('label')}
      />
      <SelectField label="Environment" error={errors.environment?.message} {...register('environment')}>
        <option value="">No environment</option>
        {ENVIRONMENTS.map((environment) => (
          <option key={environment} value={environment}>
            {ENVIRONMENT_LABEL[environment]}
          </option>
        ))}
      </SelectField>
      <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      <div className="flex gap-2">
        <IconButton type="submit" variant="primary" label={submitLabel} disabled={isSubmitting}>
          <IconSave />
        </IconButton>
        <IconButton label="Cancel subdomain form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </div>
    </form>
  )
}

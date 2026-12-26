import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { SubdomainFields } from '@/components/domains/SubdomainFields'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { SUBDOMAIN_EXISTS } from '@/domains/messages'
import type { SubdomainFormInput, SubdomainFormValues } from '@/domains/schemas'
import { subdomainSchema } from '@/domains/schemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

interface SubdomainFormProps {
  /** The domain's name in its A-label form: the label is checked against it, the FQDN being at most 253 characters. */
  domainName: string
  /** What the form starts with: the subdomain being edited. */
  initial: SubdomainFormInput
  submitLabel: string
  /** Saves the subdomain and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: SubdomainFormValues) => Promise<string | null>
  onCancel: () => void
}

/** The form of an existing subdomain: its own fields. A new one has a form of its own (`SubdomainCreateForm`). */
export const SubdomainForm = ({ domainName, initial, submitLabel, onSave, onCancel }: SubdomainFormProps) => {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<SubdomainFormInput, unknown, SubdomainFormValues>({
    resolver: zodResolver(subdomainSchema(domainName)),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(SUBDOMAIN_EXISTS, (error) => {
      setError('label', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    report(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel subdomain form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <SubdomainFields register={register} errors={errors} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

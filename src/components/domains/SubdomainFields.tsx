import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { ENVIRONMENT_LABEL, ENVIRONMENTS } from '@/domains/environment'
import type { SubdomainFormInput } from '@/domains/schemas'

interface SubdomainFieldsProps {
  register: UseFormRegister<SubdomainFormInput>
  errors: FieldErrors<SubdomainFormInput>
}

/** A subdomain's own fields, in the form of a new one and of an existing one: the label, where it runs, a note. */
export const SubdomainFields = ({ register, errors }: SubdomainFieldsProps) => (
  <>
    <TextField
      label="Label"
      autoComplete="off"
      hint="Such as staging or api.staging: the name of the domain follows it. @ is the domain itself."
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
  </>
)

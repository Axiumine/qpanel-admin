import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { CREDENTIAL_LABEL_TAKEN } from '@/domains/credentialMessages'
import {
  CREDENTIAL_KIND_LABEL,
  CREDENTIAL_KINDS,
  CREDENTIAL_SECRET_MULTILINE,
  type CredentialFormInput,
  type CredentialFormValues,
  credentialSchema
} from '@/domains/credentialSchema'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

interface CredentialFormProps {
  /** What the form starts with: the credential being edited, or an empty one. Never a secret. */
  initial: CredentialFormInput
  /** A new credential, whose secret is asked for; a saved one keeps its own when the field is left empty. */
  creating: boolean
  submitLabel: string
  /** Saves the credential and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: CredentialFormValues) => Promise<string | null>
  onCancel: () => void
}

/**
 * The form of a credential of a service, for a new one and for an existing one.
 *
 * ⚠️ **The secret is write-only.** The field starts empty and is never filled from the service, and it is emptied after each attempt.
 */
export const CredentialForm = ({ initial, creating, submitLabel, onSave, onCancel }: CredentialFormProps) => {
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<CredentialFormInput, unknown, CredentialFormValues>({
    resolver: zodResolver(credentialSchema(creating)),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(CREDENTIAL_LABEL_TAKEN, (error) => {
      setError('label', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    const refusal = await onSave(values)

    resetField('secret')
    report(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel credential form" tooltip="Cancel" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <SelectField label="Kind" {...register('kind')}>
          {CREDENTIAL_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {CREDENTIAL_KIND_LABEL[kind]}
            </option>
          ))}
        </SelectField>
        <TextField label="Label" autoComplete="off" error={errors.label?.message} {...register('label')} />
        <TextField
          label="Address"
          autoComplete="off"
          hint="Optional: where it is used, such as https://panel.example.com or sftp://web1.example.com."
          error={errors.url?.message}
          {...register('url')}
        />
        <TextField label="Username" autoComplete="off" error={errors.username?.message} {...register('username')} />
        <PasswordField
          label="Secret"
          subject="secret"
          stored
          hint={creating ? 'The password or the key. Stored encrypted.' : 'A secret is stored. Leave this empty to keep it.'}
          error={errors.secret?.message}
          onPaste={(event) => {
            // The field takes one line, and the browser would join the lines of a longer text without a word.
            // A line break at the end of the text joins nothing.
            if (!/[\r\n][^\r\n]/u.test(event.clipboardData.getData('text'))) return
            event.preventDefault()
            setError('secret', { message: CREDENTIAL_SECRET_MULTILINE })
          }}
          // The sentence about a refused paste goes once the field is written in: a form already sent checks it again.
          {...register('secret', {
            onChange: () => {
              clearErrors('secret')
            }
          })}
        />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

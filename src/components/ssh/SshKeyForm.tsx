import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { useSaveFailure } from '@/lib/useSaveFailure'
import { SSH_IDENTITY_LABEL_TAKEN, SSH_KEY_LABEL_TAKEN } from '@/ssh/messages'
import type { SshKeyFormInput, SshKeyFormValues } from '@/ssh/schemas'
import { KEY_KIND_LABEL, KEY_KINDS, secretVariables, sshKeySchema } from '@/ssh/schemas'

/** What the form hands over to save: the key's texts, those its kind has, and a secret only when it is to change. */
export interface SshKeySaveValues {
  readonly kind: SshKeyFormValues['kind']
  readonly label: string
  readonly publicKey: string | null
  readonly certificate?: string | null
  readonly location: string | null
  readonly privateKey?: string | null
  readonly passphrase?: string | null
  readonly pin?: string | null
}

interface SshKeyFormProps {
  /** What the form starts with: the key being edited, or an empty one. Never a secret. */
  initial: SshKeyFormInput
  /** The key being edited, which keeps its kind; `null` for a new one, whose kind is chosen. */
  saved: { readonly hasPrivateKey: boolean; readonly hasPassphrase: boolean; readonly hasPin: boolean } | null
  submitLabel: string
  /** Saves the key and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: SshKeySaveValues) => Promise<string | null>
  onCancel: () => void
}

type SecretName = 'privateKey' | 'passphrase' | 'pin'

/**
 * The form of a key of an SSH user: its kind (chosen once), label, public texts, where its file is, and its secrets.
 *
 * ⚠️ **The secrets are write-only.** A field starts empty and is never filled from the service: empty means "no change", a typed value
 * replaces the stored one, and the remove button removes it. After each attempt the fields are emptied.
 */
export const SshKeyForm = ({ initial, saved, submitLabel, onSave, onCancel }: SshKeyFormProps) => {
  const [removing, setRemoving] = useState<Readonly<Partial<Record<SecretName, boolean>>>>({})

  const {
    register,
    control,
    handleSubmit,
    setError,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<SshKeyFormInput, unknown, SshKeyFormValues>({
    resolver: zodResolver(sshKeySchema),
    defaultValues: initial
  })
  // Two sentences: the form serves the keys of a user and the shared identities.
  const report = useSaveFailure((refusal) => {
    if (refusal === SSH_KEY_LABEL_TAKEN || refusal === SSH_IDENTITY_LABEL_TAKEN) setError('label', { message: refusal })
  })
  const kind = useWatch({ control, name: 'kind' })

  const submit = handleSubmit(async ({ certificate, privateKey, passphrase, pin, ...values }) => {
    // A certificate is a certified key's and a PIN a security key's: what a field of another kind held is not sent.
    const refusal = await onSave({
      ...values,
      ...(values.kind === 'CERTIFICATE' ? { certificate } : {}),
      ...secretVariables('privateKey', privateKey, Boolean(removing.privateKey)),
      ...secretVariables('passphrase', passphrase, Boolean(removing.passphrase)),
      ...(values.kind === 'SECURITY_KEY' ? secretVariables('pin', pin, Boolean(removing.pin)) : {})
    })

    resetField('privateKey')
    resetField('passphrase')
    resetField('pin')
    report(refusal)
  })

  const removable = (name: SecretName, noun: string, stored: boolean) => ({
    noun,
    stored,
    removing: Boolean(removing[name]),
    onRemoving: (next: boolean) => {
      setRemoving((current) => ({ ...current, [name]: next }))
    }
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel key form" tooltip="Cancel" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        {saved === null ? (
          <SelectField label="Kind" {...register('kind')}>
            {KEY_KINDS.map((option) => (
              <option key={option} value={option}>
                {KEY_KIND_LABEL[option]}
              </option>
            ))}
          </SelectField>
        ) : null}
        <TextField
          label="Label"
          autoComplete="off"
          hint="A name for this key, such as laptop or yubikey."
          error={errors.label?.message}
          {...register('label')}
        />
        <TextareaField label="Public key" spellCheck={false} error={errors.publicKey?.message} {...register('publicKey')} />
        {kind === 'CERTIFICATE' ? (
          <TextareaField
            label="Certificate"
            spellCheck={false}
            error={errors.certificate?.message}
            {...register('certificate')}
          />
        ) : null}
        <TextField
          label="Key file location"
          autoComplete="off"
          hint="Optional: where the private key file is on your machine, such as ~/.ssh/id_ed25519. The commands use it."
          error={errors.location?.message}
          {...register('location')}
        />
        <RemovableSecret {...removable('privateKey', 'private key', saved?.hasPrivateKey === true)}>
          {(remove) => (
            <TextareaField
              label="Private key"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="off"
              translate="no"
              placeholder={saved?.hasPrivateKey === true ? 'Stored. Leave empty to keep it.' : 'Optional. Stored encrypted.'}
              error={errors.privateKey?.message}
              beside={remove}
              {...register('privateKey')}
            />
          )}
        </RemovableSecret>
        <RemovableSecret {...removable('passphrase', 'passphrase', saved?.hasPassphrase === true)}>
          {(remove) => (
            <PasswordField
              label="Passphrase"
              subject="passphrase"
              stored
              hint={saved?.hasPassphrase === true ? 'A passphrase is stored. Leave this empty to keep it.' : 'Optional.'}
              error={errors.passphrase?.message}
              beside={remove}
              {...register('passphrase')}
            />
          )}
        </RemovableSecret>
        {kind === 'SECURITY_KEY' ? (
          <RemovableSecret {...removable('pin', 'PIN', saved?.hasPin === true)}>
            {(remove) => (
              <PasswordField
                label="PIN"
                subject="PIN"
                stored
                hint={saved?.hasPin === true ? 'A PIN is stored. Leave this empty to keep it.' : 'Optional.'}
                error={errors.pin?.message}
                beside={remove}
                {...register('pin')}
              />
            )}
          </RemovableSecret>
        ) : null}
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

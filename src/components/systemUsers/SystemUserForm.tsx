import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import { secretVariables } from '@/ssh/schemas'
import { SYSTEM_USER_NAME_TAKEN } from '@/systemUsers/messages'
import type { SystemUserFormInput, SystemUserFormValues } from '@/systemUsers/schemas'
import { systemUserSchema } from '@/systemUsers/schemas'

/** What the form hands over to save. */
export interface SystemUserSaveValues {
  readonly username: string
  readonly shell: string | null
  readonly notes: string | null
  /** Only when it changes. */
  readonly password?: string | null
}

interface SystemUserFormProps {
  /** What the form starts with: the user being edited, or an empty one. */
  initial: SystemUserFormInput
  /** Whether a password is stored: only then is there one to remove. */
  hasPassword?: boolean
  submitLabel: string
  /** Saves the user and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: SystemUserSaveValues) => Promise<string | null>
  onCancel: () => void
}

/**
 * The form of a system user, for a new one and for an existing one: the name, and the password, shell and notes, each optional.
 *
 * ⚠️ **The password is write-only.** Its field starts empty and is never filled from the service: empty means "no change", a typed
 * value replaces the stored one, and the remove button removes it. After each attempt the field is emptied.
 */
export const SystemUserForm = ({ initial, hasPassword = false, submitLabel, onSave, onCancel }: SystemUserFormProps) => {
  const [removingPassword, setRemovingPassword] = useState(false)

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<SystemUserFormInput, unknown, SystemUserFormValues>({
    resolver: zodResolver(systemUserSchema),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(SYSTEM_USER_NAME_TAKEN, (error) => {
      setError('username', error)
    })
  )

  const submit = handleSubmit(async ({ username, password, shell, notes }) => {
    const refusal = await onSave({ username, shell, notes, ...secretVariables('password', password, removingPassword) })

    resetField('password')
    report(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel system user form" tooltip="Cancel" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <TextField label="Username" autoComplete="off" error={errors.username?.message} {...register('username')} />
        <RemovableSecret noun="password" stored={hasPassword} removing={removingPassword} onRemoving={setRemovingPassword}>
          {(remove) => (
            <PasswordField
              label="Password"
              subject="password"
              stored
              hint={
                hasPassword
                  ? 'A password is stored. Leave this empty to keep it, or type a new one.'
                  : 'Optional. It is stored encrypted and can be revealed later.'
              }
              error={errors.password?.message}
              beside={remove}
              {...register('password')}
            />
          )}
        </RemovableSecret>
        <TextField
          label="Shell"
          placeholder="/bin/bash, /bin/sh"
          autoComplete="off"
          error={errors.shell?.message}
          {...register('shell')}
        />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

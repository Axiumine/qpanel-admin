import type { SshAuthMethod } from '@gql/adminResource/graphql'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { LoginsEditor } from '@/components/ssh/LoginsEditor'
import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import type { Logins } from '@/ssh/logins'
import { loginsProblem } from '@/ssh/logins'
import type { SshUserFormInput, SshUserFormValues } from '@/ssh/schemas'
import { secretVariables, sshUserSchema } from '@/ssh/schemas'

/** What the form hands over to save: the user's texts, the ways to log in, and a secret only when it is to change. */
export interface SshUserSaveValues {
  readonly username: string
  readonly notes: string | null
  readonly logins: SshAuthMethod[][]
  readonly password?: string | null
  readonly otp?: string | null
}

interface SshUserFormProps {
  /** What the form starts with: the user being edited, or an empty one. Never a secret. */
  initial: SshUserFormInput
  initialLogins: Logins
  /** Whether the user being edited has each secret stored: only then is there one to remove. */
  hasPassword: boolean
  hasOtp: boolean
  submitLabel: string
  /** Saves the user and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: SshUserSaveValues) => Promise<string | null>
  onCancel: () => void
}

/**
 * The form of an SSH user, for a new one and for an existing one.
 *
 * ⚠️ **The secrets are write-only.** A field starts empty and is never filled from the service: empty means "no change", a typed value
 * replaces the stored one, and the remove button removes it. After each attempt the fields are emptied.
 */
export const SshUserForm = ({
  initial,
  initialLogins,
  hasPassword,
  hasOtp,
  submitLabel,
  onSave,
  onCancel
}: SshUserFormProps) => {
  const [failure, setFailure] = useState<string | null>(null)
  const [logins, setLogins] = useState(initialLogins)
  const [problem, setProblem] = useState<string | null>(null)
  const [removingPassword, setRemovingPassword] = useState(false)
  const [removingOtp, setRemovingOtp] = useState(false)

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<SshUserFormInput, unknown, SshUserFormValues>({
    resolver: zodResolver(sshUserSchema),
    defaultValues: initial
  })

  const submit = handleSubmit(async ({ username, notes, password, otp }) => {
    const refused = loginsProblem(logins)

    setProblem(refused)

    if (refused !== null) return

    const refusal = await onSave({
      username,
      notes,
      logins: logins.map((steps) => [...steps]),
      ...secretVariables('password', password, removingPassword),
      ...secretVariables('otp', otp, removingOtp)
    })

    resetField('password')
    resetField('otp')
    setFailure(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel SSH user form" tooltip="Cancel" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="flex max-w-xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        <TextField label="Username" autoComplete="off" error={errors.username?.message} {...register('username')} />
        <LoginsEditor
          logins={logins}
          problem={problem}
          onChange={(next) => {
            setProblem(null)
            setLogins(next)
          }}
        />
        <RemovableSecret noun="password" stored={hasPassword} removing={removingPassword} onRemoving={setRemovingPassword}>
          {(remove) => (
            <PasswordField
              label="Password"
              subject="SSH password"
              autoComplete="new-password"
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
        <RemovableSecret noun="one-time code secret" stored={hasOtp} removing={removingOtp} onRemoving={setRemovingOtp}>
          {(remove) => (
            <PasswordField
              label="One-time code secret"
              subject="one-time code secret"
              autoComplete="off"
              hint={
                hasOtp
                  ? 'A secret is stored. Leave this empty to keep it, or type a new one.'
                  : 'Optional: the seed or the recovery codes behind the one-time code.'
              }
              error={errors.otp?.message}
              beside={remove}
              {...register('otp')}
            />
          )}
        </RemovableSecret>
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

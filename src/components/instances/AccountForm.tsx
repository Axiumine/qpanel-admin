import { zodResolver } from '@hookform/resolvers/zod'
import type { Ref } from 'react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import type { AccountFormInput, AccountFormValues } from '@/accounts/schemas'
import { accountSchema, passwordVariables } from '@/accounts/schemas'
import { RoleEditor } from '@/components/instances/RoleEditor'
import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { databaseSentences } from '@/databases/messages'
import type { EngineName } from '@/instances/engines'
import { ENGINE_WORDS } from '@/instances/words'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

/** What the form hands over to save: the credential's fields, its roles, and a `password` only when it is to change. */
export type AccountSaveValues = Omit<AccountFormValues, 'password'> & {
  readonly roles: string[]
  readonly password?: string | null
}

interface AccountFormProps {
  /**
   * Whose form it is: a management account of an instance (`account`) or an application database user (`user`). They are the same
   * credential: the two differ by the names of the form's cross and password field.
   */
  variant: 'account' | 'user'
  /**
   * The engine of the instance: it decides which of the authentication database and the host part the form has, and what the fields are
   * called (a Qdrant account is an API key with a name).
   */
  engine: EngineName
  /** What the form starts with: the account being edited, or an empty one. Never a password. */
  initial: AccountFormInput
  /** The rules the form is checked against, when they are more than the engine's own (`accountSchema`). */
  schema?: ReturnType<typeof accountSchema> | undefined
  initialRoles: readonly string[]
  /** Whether the account being edited has a password stored: only then is there one to remove. */
  hasPassword: boolean
  submitLabel: string
  /** Saves the account and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: AccountSaveValues) => Promise<string | null>
  /** None where what holds the form has the cross that leaves it. */
  onCancel?: (() => void) | undefined
  /** The form itself: where a + opens it, `focusFirstField`. */
  ref?: Ref<HTMLFormElement> | undefined
}

/**
 * The form of a management account or an application database user, for a new one and for an existing one.
 *
 * ⚠️ **The password is write-only.** The field starts empty and is never filled from the service (no operation answers a password):
 * empty means "no change", a typed password replaces the stored one, and "Remove password" removes it (the field is hidden meanwhile, so
 * that what is on the screen is what is sent). After each attempt the field is emptied, so that a refused password does not sit in the form
 * (an account that was saved closes its form). The password is a form value and a mutation variable, never cached.
 */
export const AccountForm = ({
  ref,
  variant,
  engine,
  initial,
  schema,
  initialRoles,
  hasPassword,
  submitLabel,
  onSave,
  onCancel
}: AccountFormProps) => {
  const [roles, setRoles] = useState(initialRoles)
  const [removing, setRemoving] = useState(false)
  const words = ENGINE_WORDS[engine]

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<AccountFormInput, unknown, AccountFormValues>({
    resolver: zodResolver(schema ?? accountSchema(engine)),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(databaseSentences(engine).userNameTaken, (error) => {
      setError('username', error)
    })
  )

  const submit = handleSubmit(async ({ password, ...values }) => {
    const refusal = await onSave({
      ...values,
      roles: [...roles],
      ...passwordVariables(password, removing)
    })

    resetField('password')
    report(refusal)
  })

  return (
    <form ref={ref} onSubmit={submit} noValidate className="flex flex-col gap-3">
      {onCancel === undefined ? null : (
        <FormCorner>
          <IconButton label={`Cancel ${variant === 'account' ? 'account' : words.user} form`} onClick={onCancel}>
            <IconX />
          </IconButton>
        </FormCorner>
      )}
      <div className="field-grid">
        <TextField label={words.nameLabel} autoComplete="off" error={errors.username?.message} {...register('username')} />
        <RemovableSecret noun={words.secret} stored={hasPassword} removing={removing} onRemoving={setRemoving}>
          {(remove) => (
            <PasswordField
              label={words.secretLabel}
              subject={variant === 'account' ? `account ${words.secret}` : words.userSecret}
              stored
              hint={
                hasPassword
                  ? `${words.aSecret} is stored. Leave this empty to keep it, or type a new one.`
                  : 'Optional. It is stored encrypted and can be revealed later.'
              }
              error={errors.password?.message}
              beside={remove}
              {...register('password')}
            />
          )}
        </RemovableSecret>
        {engine === 'MONGODB' ? (
          <TextField
            label="Authentication database"
            autoComplete="off"
            hint="Optional. MongoDB's authSource, such as admin."
            error={errors.authDatabase?.message}
            {...register('authDatabase')}
          />
        ) : null}
        {engine === 'MYSQL' ? (
          <TextField
            label="Host part"
            autoComplete="off"
            hint="Optional. Where the account may connect from; empty means any host (%)."
            error={errors.hostPattern?.message}
            {...register('hostPattern')}
          />
        ) : null}
        <RoleEditor engine={engine} roles={roles} onChange={setRoles} />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

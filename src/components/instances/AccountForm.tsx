import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import type { AccountFormInput, AccountFormValues } from '@/accounts/schemas'
import { accountSchema, passwordVariables } from '@/accounts/schemas'
import { RoleEditor } from '@/components/instances/RoleEditor'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconKeyOff, IconSave, IconUndo, IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import type { EngineName } from '@/instances/engines'

/**
 * What the form hands over to save: the credential's fields, its roles, and a `password` only when it is to change. The authentication
 * database is a management account's: the form of an application database user hands over no `authDatabase` key at all.
 */
export type AccountSaveValues = Omit<AccountFormValues, 'password' | 'authDatabase'> & {
  readonly authDatabase?: string | null
  readonly roles: string[]
  readonly password?: string | null
}

interface AccountFormProps {
  /**
   * Whose form it is: a management account of an instance (`account`) or an application database user (`user`). They are the same
   * credential but for MongoDB's authentication database, which only an account has.
   */
  variant: 'account' | 'user'
  /** The engine of the instance: it decides which of the authentication database and the host part the form has. */
  engine: EngineName
  /** What the form starts with: the account being edited, or an empty one. Never a password. */
  initial: AccountFormInput
  /** The rules the form is checked against, when they are more than the engine's own (`accountSchema`). */
  schema?: ReturnType<typeof accountSchema> | undefined
  initialRoles: readonly string[]
  /** Whether the account being edited has a password stored: only then is there one to remove. */
  hasPassword: boolean
  submitLabel: string
  /** Saves the account and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: AccountSaveValues) => Promise<string | null>
  onCancel: () => void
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
  const [failure, setFailure] = useState<string | null>(null)
  const [roles, setRoles] = useState(initialRoles)
  const [removing, setRemoving] = useState(false)

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<AccountFormInput, unknown, AccountFormValues>({
    resolver: zodResolver(schema ?? accountSchema(engine)),
    defaultValues: initial
  })

  const submit = handleSubmit(async ({ password, authDatabase, ...values }) => {
    const refusal = await onSave({
      ...values,
      ...(variant === 'account' ? { authDatabase } : {}),
      roles: [...roles],
      ...passwordVariables(password, removing)
    })

    resetField('password')
    setFailure(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <TextField label="Username" autoComplete="off" error={errors.username?.message} {...register('username')} />
      {variant === 'account' && engine === 'MONGODB' ? (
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
      {removing ? null : (
        <PasswordField
          label="Password"
          subject={`${variant} password`}
          autoComplete="new-password"
          hint={
            hasPassword
              ? 'A password is stored. Leave this empty to keep it, or type a new one.'
              : 'Optional. It is stored encrypted and can be revealed later.'
          }
          error={errors.password?.message}
          {...register('password')}
        />
      )}
      {hasPassword ? (
        removing ? (
          <div className="flex items-center gap-2">
            <p role="status" className="text-sm">
              The password will be removed when you save.
            </p>
            <IconButton
              label="Keep password"
              onClick={() => {
                setRemoving(false)
              }}
            >
              <IconUndo />
            </IconButton>
          </div>
        ) : (
          <div>
            <IconButton
              label="Remove password"
              onClick={() => {
                setRemoving(true)
              }}
            >
              <IconKeyOff />
            </IconButton>
          </div>
        )
      ) : null}
      <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      <div className="flex gap-2">
        <IconButton type="submit" variant="primary" label={submitLabel} disabled={isSubmitting}>
          <IconSave />
        </IconButton>
        <IconButton label={`Cancel ${variant} form`} onClick={onCancel}>
          <IconX />
        </IconButton>
      </div>
    </form>
  )
}

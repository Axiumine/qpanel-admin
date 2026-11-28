import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import type { AccountFormInput, AccountFormValues } from '@/accounts/schemas'
import { accountSchema, passwordVariables } from '@/accounts/schemas'
import { RoleEditor } from '@/components/instances/RoleEditor'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/FormError'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import type { EngineName } from '@/instances/engines'

/** What the form hands over to save: the account's fields, its roles, and a `password` only when it is to change. */
export type AccountSaveValues = Omit<AccountFormValues, 'password'> & {
  readonly roles: string[]
  readonly password?: string | null
}

interface AccountFormProps {
  /** The engine of the account's instance: it decides which of the authentication database and the host part the form has. */
  engine: EngineName
  /** What the form starts with: the account being edited, or an empty one. Never a password. */
  initial: AccountFormInput
  initialRoles: readonly string[]
  /** Whether the account being edited has a password stored: only then is there one to remove. */
  hasPassword: boolean
  submitLabel: string
  /** Saves the account and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: AccountSaveValues) => Promise<string | null>
  onCancel: () => void
}

/**
 * The form of a management account, for a new one and for an existing one.
 *
 * ⚠️ **The password is write-only.** The field starts empty and is never filled from the service (no operation answers a password):
 * empty means "no change", a typed password replaces the stored one, and "Remove password" removes it (the field is hidden meanwhile, so
 * that what is on the screen is what is sent). After each attempt the field is emptied, so that a refused password does not sit in the form
 * (an account that was saved closes its form). The password is a form value and a mutation variable, never cached.
 */
export const AccountForm = ({ engine, initial, initialRoles, hasPassword, submitLabel, onSave, onCancel }: AccountFormProps) => {
  const [failure, setFailure] = useState<string | null>(null)
  const [roles, setRoles] = useState(initialRoles)
  const [removing, setRemoving] = useState(false)

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<AccountFormInput, unknown, AccountFormValues>({
    resolver: zodResolver(accountSchema(engine)),
    defaultValues: initial
  })

  const submit = handleSubmit(async ({ password, ...values }) => {
    const refusal = await onSave({ ...values, roles: [...roles], ...passwordVariables(password, removing) })

    resetField('password')
    setFailure(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <TextField label="Username" autoComplete="off" error={errors.username?.message} {...register('username')} />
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
      {removing ? null : (
        <TextField
          label="Password"
          type="password"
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
            <Button
              variant="ghost"
              onClick={() => {
                setRemoving(false)
              }}
            >
              Keep password
            </Button>
          </div>
        ) : (
          <div>
            <Button
              variant="ghost"
              onClick={() => {
                setRemoving(true)
              }}
            >
              Remove password
            </Button>
          </div>
        )
      ) : null}
      <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

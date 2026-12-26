import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { passwordVariables } from '@/accounts/schemas'
import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'
import type { DatacenterProviderFormInput, DatacenterProviderFormValues } from '@/datacenters/providerSchemas'
import { datacenterProviderSchema } from '@/datacenters/providerSchemas'
import { useSaveFailure } from '@/lib/useSaveFailure'

/** What the form hands over to save: the provider's fields, and a `password` only when it is to change. */
export type DatacenterProviderSaveValues = Omit<DatacenterProviderFormValues, 'password'> & {
  readonly password?: string | null
}

export interface DatacenterProviderFormProps {
  /** What the form starts with: the provider being edited, or the empty form of a new one. Never a password. */
  initial: Omit<DatacenterProviderFormInput, 'password'>
  /** Whether the provider being edited has a password stored: only then is there one to remove. */
  hasPassword: boolean
  submitLabel: string
  /** Saves the provider and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: DatacenterProviderSaveValues) => Promise<string | null>
}

/**
 * The datacenter provider form, for a new provider and for an existing one: a name, and optionally a website, a username and a
 * password.
 *
 * ⚠️ **The password is write-only**, as an account's is: the field starts empty, empty means "no change", "Remove password" removes
 * the stored one, and after each attempt the field is emptied.
 */
export const DatacenterProviderForm = ({ initial, hasPassword, submitLabel, onSave }: DatacenterProviderFormProps) => {
  const [failure, setFailure] = useSaveFailure()
  const [removing, setRemoving] = useState(false)

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<DatacenterProviderFormInput, unknown, DatacenterProviderFormValues>({
    resolver: zodResolver(datacenterProviderSchema),
    defaultValues: { ...initial, password: '' }
  })

  const submit = handleSubmit(async ({ password, ...values }) => {
    const refusal = await onSave({ ...values, ...passwordVariables(password, removing) })

    resetField('password')
    setFailure(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel datacenter provider form">
          <Link to="/settings/datacenter-providers">
            <IconX />
          </Link>
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        {failure === null ? null : <FormError message={failure} />}
        <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Website"
          type="url"
          autoComplete="off"
          hint="Optional. An address that starts with http:// or https://."
          error={errors.websiteUrl?.message}
          {...register('websiteUrl')}
        />
        <TextField
          label="Username"
          autoComplete="off"
          hint="Optional. The account at the provider."
          error={errors.username?.message}
          {...register('username')}
        />
        <RemovableSecret noun="password" stored={hasPassword} removing={removing} onRemoving={setRemoving}>
          {(remove) => (
            <PasswordField
              label="Password"
              subject="provider password"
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
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

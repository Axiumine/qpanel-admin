import type { IconInput } from '@gql/adminResource/graphql'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { passwordVariables } from '@/accounts/schemas'
import { StoredPassword } from '@/components/instances/StoredPassword'
import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconField } from '@/components/ui/IconField'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextField } from '@/components/ui/TextField'
import { PROVIDER_NAME_TAKEN } from '@/datacenters/providerMessages'
import type { DatacenterProviderFormInput, DatacenterProviderFormValues } from '@/datacenters/providerSchemas'
import { datacenterProviderSchema, hexColor, PROVIDER_COLOR_DEFAULT } from '@/datacenters/providerSchemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import { iconVariables } from '@/registrars/iconChange'
import { useIconChoice } from '@/registrars/useIconChoice'

/** What the form hands over to save: the provider's fields, and a `password` and a `logo` only when they are to change. */
export type DatacenterProviderSaveValues = Omit<DatacenterProviderFormValues, 'password'> & {
  readonly password?: string | null
  readonly logo?: IconInput | null | undefined
}

export interface DatacenterProviderFormProps {
  /** What the form starts with: the provider being edited, or the empty form of a new one. Never a password. */
  initial: {
    readonly name: string
    readonly websiteUrl: string
    readonly username: string
    readonly logoDataUrl: string | null
    readonly color: string | null
  }
  /**
   * The stored password of the provider being edited, as `revealSecret` takes it, or `null` for none: only with one is there one to
   * show, copy or remove.
   */
  secretId: string | null
  submitLabel: string
  /** Saves the provider and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: DatacenterProviderSaveValues) => Promise<string | null>
}

/**
 * The datacenter provider form, for a new provider and for an existing one: a name, and optionally a website, a username, a
 * password, a logo (as a registrar's icon) and a color for the map.
 *
 * ⚠️ **The password field is write-only**, as an account's is: it starts empty, empty means "no change", "Remove password" removes
 * the stored one, and after each attempt the field is emptied. The stored one is shown above the field, masked, and only
 * `revealSecret` reads it.
 */
export const DatacenterProviderForm = ({ initial, secretId, submitLabel, onSave }: DatacenterProviderFormProps) => {
  const [removing, setRemoving] = useState(false)
  const { icon, error: logoError, preparing, choose, remove: removeLogo } = useIconChoice()

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    setValue,
    control,
    formState: { errors, isSubmitting }
  } = useForm<DatacenterProviderFormInput, unknown, DatacenterProviderFormValues>({
    resolver: zodResolver(datacenterProviderSchema),
    defaultValues: {
      name: initial.name,
      websiteUrl: initial.websiteUrl,
      username: initial.username,
      password: '',
      ownColor: initial.color !== null,
      color: initial.color ?? PROVIDER_COLOR_DEFAULT
    }
  })
  const report = useSaveFailure(
    takenField(PROVIDER_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )
  const ownColor = useWatch({ control, name: 'ownColor' })
  const color = useWatch({ control, name: 'color' })

  const submit = handleSubmit(async ({ password, ...values }) => {
    const { icon: logo } = iconVariables(icon)
    // An `undefined` logo is not sent, which leaves the saved one alone; `null` removes it.
    const refusal = await onSave({ ...values, ...passwordVariables(password, removing), logo })

    resetField('password')
    report(refusal)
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
        <div className="flex flex-col gap-2">
          {secretId === null ? null : (
            <div>
              <span className="text-xs text-ink-muted">Stored password</span>
              <StoredPassword secretId={secretId} owner={initial.name} />
            </div>
          )}
          <RemovableSecret noun="password" stored={secretId !== null} removing={removing} onRemoving={setRemoving}>
            {(remove) => (
              <PasswordField
                label="Password"
                subject="provider password"
                stored
                hint={
                  secretId === null
                    ? 'Optional. It is stored encrypted and can be revealed later.'
                    : 'A password is stored. Leave this empty to keep it, or type a new one.'
                }
                error={errors.password?.message}
                beside={remove}
                {...register('password')}
              />
            )}
          </RemovableSecret>
        </div>
        <IconField
          noun="Logo"
          icon={icon}
          saved={initial.logoDataUrl}
          error={logoError}
          onChoose={choose}
          onRemove={removeLogo}
        />
        <div className="flex flex-col gap-2">
          <CheckboxField label="Own color on the map" {...register('ownColor')} />
          {ownColor ? (
            <div className="flex items-start gap-2">
              <label className="flex flex-col gap-1 text-sm font-medium">
                Map color
                <input
                  type="color"
                  className="h-9 w-16 rounded-box border border-line bg-surface p-1"
                  // A color input takes `#rrggbb` only: it shows the default while the text beside it is not a color.
                  value={hexColor(color) ?? PROVIDER_COLOR_DEFAULT}
                  onChange={(event) => setValue('color', event.target.value, { shouldValidate: true })}
                />
              </label>
              <TextField
                label="Hex code"
                autoComplete="off"
                spellCheck={false}
                error={errors.color?.message}
                {...register('color')}
              />
            </div>
          ) : null}
        </div>
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting || preparing} />
    </form>
  )
}

import type { SshJumpUsersQuery } from '@gql/adminResource/graphql'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { SshJumpUsersDocument } from '@/api/operations/adminResource/sshJumpUsers'
import { KnockPortFields } from '@/components/ssh/KnockPortFields'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconSave, IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { JUMP_USERS_UNAVAILABLE } from '@/ssh/messages'
import type { EndpointFormInput, EndpointFormValues } from '@/ssh/schemas'
import { endpointSchema } from '@/ssh/schemas'

interface SshEndpointFormProps {
  idServer: string
  initial: EndpointFormInput
  /** Saves the endpoint and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: EndpointFormValues) => Promise<string | null>
  onCancel: () => void
}

type JumpUsers = SshJumpUsersQuery['sshJumpUsers']

/** A port just added to a knock sequence. */
const emptyPort = () => ({ port: '', protocol: 'TCP' as const })

const CancelButton = ({ onCancel }: { onCancel: () => void }) => (
  <IconButton label="Cancel SSH address form" tooltip="Cancel" onClick={onCancel}>
    <IconX />
  </IconButton>
)

const Fields = ({ initial, jumpUsers, onSave, onCancel }: Omit<SshEndpointFormProps, 'idServer'> & { jumpUsers: JumpUsers }) => {
  const [failure, setFailure] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm<EndpointFormInput, unknown, EndpointFormValues>({
    resolver: zodResolver(endpointSchema),
    defaultValues: initial
  })
  const knock = useFieldArray({ control, name: 'knockSequence' })
  const close = useFieldArray({ control, name: 'knockCloseSequence' })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  // With no knock there is nothing to close, to pause between or to hold open: those fields go, and what they held with them, so that a
  // mistake in one of them cannot hold up a save from a place nobody sees.
  const removeKnock = (index: number) => {
    if (knock.fields.length === 1) {
      close.replace([])
      setValue('knockDelayMs', '')
      setValue('knockOpenSeconds', '')
    }

    knock.remove(index)
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <TextField
        label="Host"
        autoComplete="off"
        hint="A host name or an IP address."
        error={errors.host?.message}
        {...register('host')}
      />
      <TextField
        label="SSH port"
        inputMode="numeric"
        autoComplete="off"
        hint="Empty means 22."
        error={errors.port?.message}
        {...register('port')}
      />
      <SelectField label="Reached through" hint="A user of another server to pass through first." {...register('idJumpUser')}>
        <option value="">Directly</option>
        {jumpUsers.map((user) => (
          <option key={user.idUser} value={user.idUser}>
            {`${user.serverName} (${user.datacenterName}): ${user.username}`}
          </option>
        ))}
      </SelectField>
      <KnockPortFields
        name="knockSequence"
        title="Port knocking"
        word="knock"
        hint="The ports to knock, in order, before the SSH port opens. None when the server does not knock."
        rows={knock.fields}
        register={register}
        errors={errors}
        onAdd={() => {
          knock.append(emptyPort())
        }}
        onMove={knock.move}
        onRemove={removeKnock}
      />
      {knock.fields.length === 0 ? null : (
        <>
          <KnockPortFields
            name="knockCloseSequence"
            title="Closing knock"
            word="closing"
            hint="The ports to knock, in order, after the session. Optional."
            rows={close.fields}
            register={register}
            errors={errors}
            onAdd={() => {
              close.append(emptyPort())
            }}
            onMove={close.move}
            onRemove={close.remove}
          />
          <TextField
            label="Pause between knocks (ms)"
            inputMode="numeric"
            autoComplete="off"
            hint="Optional."
            error={errors.knockDelayMs?.message}
            {...register('knockDelayMs')}
          />
          <TextField
            label="Port stays open for (seconds)"
            inputMode="numeric"
            autoComplete="off"
            hint="Optional: how long the server leaves the port open after the knock."
            error={errors.knockOpenSeconds?.message}
            {...register('knockOpenSeconds')}
          />
        </>
      )}
      <div className="flex gap-2">
        <IconButton type="submit" variant="primary" label="Save SSH address" disabled={isSubmitting}>
          <IconSave />
        </IconButton>
        <CancelButton onCancel={onCancel} />
      </div>
    </form>
  )
}

/**
 * The form of a server's SSH endpoint: address, the user passed through, and the knock. The users to pass through are asked of the
 * service first (`network-only`), and the form is drawn with them: a select drawn without its saved option would show another one.
 */
export const SshEndpointForm = ({ idServer, ...form }: SshEndpointFormProps) => {
  const [{ data, error }] = useQuery({
    query: SshJumpUsersDocument,
    variables: { idServer },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  // A refused query answers `data: null`.
  const jumpUsers = data?.sshJumpUsers

  if (jumpUsers !== undefined) return <Fields jumpUsers={jumpUsers} {...form} />

  return (
    <div className="flex flex-col items-start gap-3">
      {error === undefined ? <Loading label="Loading the form…" /> : <FormError message={JUMP_USERS_UNAVAILABLE} />}
      <CancelButton onCancel={form.onCancel} />
    </div>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { ServerHardwareFields } from '@/components/servers/ServerHardwareFields'
import { ServerReverseDnsFields } from '@/components/servers/ServerReverseDnsFields'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import { SERVER_ADDRESS_GROUPS } from '@/servers/addresses'
import { SERVER_NAME_TAKEN } from '@/servers/messages'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'
import { serverSchema } from '@/servers/schemas'

interface ServerFormProps {
  /** What the form starts with: the server being edited, or an empty one. */
  initial: ServerFormInput
  /** The ISO image the server has, for the picker to offer at once. */
  isoImage?: { readonly id: string; readonly name: string } | null
  /** The GPUs the server has, with their names, for the same reason. */
  gpus?: readonly { readonly idGpu: string; readonly name: string }[]
  submitLabel: string
  /** Saves the server and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: ServerFormValues) => Promise<string | null>
  onCancel: () => void
}

/** The form of a server, for a new one and for an existing one: a name, its purchase date, its address lists, the reverse DNS of the public ones, a note, and what is known of the machine. Its datacenter is the page's. */
export const ServerForm = ({ initial, isoImage = null, gpus = [], submitLabel, onSave, onCancel }: ServerFormProps) => {
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<ServerFormInput, unknown, ServerFormValues>({ resolver: zodResolver(serverSchema), defaultValues: initial })
  const report = useSaveFailure(
    takenField(SERVER_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )

  const submit = handleSubmit(async (values) => {
    report(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel server form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <TextField label="Server name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Purchase date"
          type="date"
          hint="Optional: the day the server was bought. Renewals are counted from it. Left blank, a new server takes today."
          error={errors.createdOn?.message}
          {...register('createdOn')}
        />
        {SERVER_ADDRESS_GROUPS.map(({ title, lists }) => (
          <fieldset key={title} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
            <legend className="mb-1 text-sm font-semibold">{title}</legend>
            {lists.map(([list, label]) => (
              <TextareaField
                key={list}
                label={label}
                placeholder="One address per line"
                autoComplete="off"
                error={errors[list]?.message}
                {...register(list)}
              />
            ))}
            {title === 'Public IPs' ? <ServerReverseDnsFields control={control} /> : null}
          </fieldset>
        ))}
        <TextareaField label="Server notes" error={errors.notes?.message} {...register('notes')} />
        <ServerHardwareFields control={control} register={register} errors={errors} current={isoImage} currentGpus={gpus} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

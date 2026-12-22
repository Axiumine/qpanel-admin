import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'

import { ServerSelect } from '@/components/domains/ServerSelect'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { FREQUENCY_LABEL, INVOICE_FREQUENCIES } from '@/domains/frequency'
import type { Option } from '@/domains/options'
import type { ServiceFormInput, ServiceFormValues } from '@/domains/schemas'
import { priceHint, serviceSchema } from '@/domains/schemas'
import { useSaveFailure } from '@/lib/useSaveFailure'

interface ServiceFormProps {
  /** What the form starts with: the service being edited, or an empty one. */
  initial: ServiceFormInput
  /** The rules the form is checked against, when they are more than a service's own (`serviceSchema`). */
  schema?: typeof serviceSchema
  /** The server of the service being edited, if it has one. */
  savedServer?: Option | undefined
  submitLabel: string
  /** Saves the service and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: ServiceFormValues) => Promise<string | null>
  onCancel: () => void
}

/**
 * The form of a service, for a new one and for an existing one: its name, where it listens (a server, a host and a port, a host only on
 * a server, and one whenever a server has a port), where it is opened, its version and its repository, and what it is billed. The price, how often it is invoiced and the days to pay are one
 * group that is all there or not at all: the box "Billed on its own" says which, and the three fields are there only while it is ticked.
 */
export const ServiceForm = ({
  initial,
  schema = serviceSchema,
  savedServer,
  submitLabel,
  onSave,
  onCancel
}: ServiceFormProps) => {
  const [failure, setFailure] = useSaveFailure()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting }
  } = useForm<ServiceFormInput, unknown, ServiceFormValues>({ resolver: zodResolver(schema), defaultValues: initial })

  const invoiced = useWatch({ control, name: 'invoiced' })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel service form" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="flex max-w-xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <ServerSelect saved={savedServer} error={errors.idServer?.message} {...register('idServer')} />
        <TextField
          label="IP or localhost"
          autoComplete="off"
          placeholder="10.0.0.5 or localhost"
          hint="Where it listens. Needed with a server and a port."
          error={errors.host?.message}
          {...register('host')}
        />
        <TextField
          label="Port"
          autoComplete="off"
          inputMode="numeric"
          hint="1 to 65535, or empty for none."
          error={errors.port?.message}
          {...register('port')}
        />
        <TextField
          label="URL"
          autoComplete="off"
          inputMode="url"
          placeholder="https://example.com"
          hint="Where it is opened, or empty."
          error={errors.url?.message}
          {...register('url')}
        />
        <TextField label="Version" autoComplete="off" error={errors.version?.message} {...register('version')} />
        <TextField
          label="Repository"
          autoComplete="off"
          placeholder="git@host:owner/repository.git"
          hint="An http, https or ssh address, or git@host:path."
          error={errors.repositoryUrl?.message}
          {...register('repositoryUrl')}
        />
        <CheckboxField label="Billed on its own" {...register('invoiced')} />
        {invoiced ? (
          <>
            <TextField
              label="Price (EUR)"
              autoComplete="off"
              inputMode="decimal"
              hint={priceHint()}
              error={errors.price?.message}
              {...register('price')}
            />
            <SelectField label="Invoiced" error={errors.invoiceFrequency?.message} {...register('invoiceFrequency')}>
              {INVOICE_FREQUENCIES.map((frequency) => (
                <option key={frequency} value={frequency}>
                  {FREQUENCY_LABEL[frequency]}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Days to pay"
              autoComplete="off"
              inputMode="numeric"
              hint="0 to 365 days from the invoice."
              error={errors.paymentTermsDays?.message}
              {...register('paymentTermsDays')}
            />
          </>
        ) : null}
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement } from 'react'
import { useEffect, useState } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'

import { EnvironmentsField } from '@/components/instances/EnvironmentsField'
import { NodeFields } from '@/components/instances/NodeFields'
import { ParamFields } from '@/components/instances/ParamFields'
import { Button } from '@/components/ui/Button'
import { CheckboxField } from '@/components/ui/CheckboxField'
import { FormError } from '@/components/ui/FormError'
import { Loading } from '@/components/ui/Loading'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { DATACENTER_OPTIONS_UNAVAILABLE } from '@/datacenters/messages'
import { useDatacenterOptions, withSaved } from '@/datacenters/options'
import type { Option, OptionsPage } from '@/domains/options'
import { moreThanListed } from '@/domains/options'
import { ENGINE_LABEL, ENGINE_TOPOLOGIES, ENGINES, hasReplicaSetName, hasTopology, TOPOLOGY_LABEL } from '@/instances/engines'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'
import { instanceSchema } from '@/instances/schemas'

export interface InstanceFormProps {
  /** What the form starts with: the instance being edited, or the defaults of a new one. */
  initial: InstanceFormInput
  /** The datacenters a saved instance's nodes name, so that they are offered even when the picker's page lacks them. */
  current?: readonly Option[] | undefined
  /** An instance keeps its engine: the edit form shows it and does not offer it. */
  engineLocked: boolean
  submitLabel: string
  /** The link that leaves the form, rendered as a ghost button: back to the list, or back to the instance. */
  cancel: ReactElement
  /** Saves the instance and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: InstanceFormValues) => Promise<string | null>
}

interface FieldsProps extends Omit<InstanceFormProps, 'current'> {
  datacenters: OptionsPage
  saved: readonly Option[]
}

const Fields = ({ initial, datacenters, saved, engineLocked, submitLabel, cancel, onSave }: FieldsProps) => {
  const [failure, setFailure] = useState<string | null>(null)

  const form = useForm<InstanceFormInput, unknown, InstanceFormValues>({
    resolver: zodResolver(instanceSchema),
    defaultValues: initial
  })
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors, isSubmitting }
  } = form

  const engine = useWatch({ control, name: 'engine' })
  const topology = useWatch({ control, name: 'topology' })

  // A topology the engine does not have (the admin chose another engine) goes back to the one every engine has.
  useEffect(() => {
    if (!hasTopology(engine, topology)) setValue('topology', 'STANDALONE')
  }, [engine, topology, setValue])

  // Each engine has roles of its own, so a role chosen for one engine means nothing on another.
  const clearRoles = () => {
    getValues('nodes').forEach((_node, index) => {
      setValue(`nodes.${index}.nodeRole`, '')
    })
  }

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-6">
        {failure === null ? null : <FormError message={failure} />}
        <div className="flex max-w-xl flex-col gap-4">
          <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
          {engineLocked ? (
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium">Engine</span>
              <span className="text-sm">{ENGINE_LABEL[engine]}</span>
              <p className="text-xs text-ink-muted">An instance keeps its engine.</p>
            </div>
          ) : (
            <SelectField label="Engine" error={errors.engine?.message} {...register('engine', { onChange: clearRoles })}>
              {ENGINES.map((name) => (
                <option key={name} value={name}>
                  {ENGINE_LABEL[name]}
                </option>
              ))}
            </SelectField>
          )}
          <TextField
            label="Version"
            autoComplete="off"
            hint="Optional. Such as 8.0 or 16.4."
            error={errors.version?.message}
            {...register('version')}
          />
          <SelectField label="Topology" error={errors.topology?.message} {...register('topology')}>
            {ENGINE_TOPOLOGIES[engine].map((name) => (
              <option key={name} value={name}>
                {TOPOLOGY_LABEL[name]}
              </option>
            ))}
          </SelectField>
          {hasReplicaSetName(engine, topology) ? (
            <TextField
              label="Replica set name"
              autoComplete="off"
              hint="Optional. The name of the MongoDB replica set."
              error={errors.replicaSetName?.message}
              {...register('replicaSetName')}
            />
          ) : null}
          <EnvironmentsField error={errors.environments?.message} {...register('environments')} />
          <CheckboxField label="Uses TLS" {...register('tls')} />
          <TextField
            label="SRV host"
            autoComplete="off"
            hint="Optional. The SRV record host of a mongodb+srv connection."
            error={errors.srvHost?.message}
            {...register('srvHost')}
          />
          <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
        </div>
        <NodeFields datacenters={withSaved(datacenters, saved)} datacentersHint={moreThanListed(datacenters)} />
        <ParamFields />
        <div className="flex gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {submitLabel}
          </Button>
          <Button asChild variant="ghost">
            {cancel}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}

/**
 * The instance form, for a new instance and for an existing one. It first reads the datacenters the nodes' pickers offer: the form is
 * drawn once they are there, because a `<select>` that starts on a saved value needs its options in place when react-hook-form sets
 * it. The pickers list at most 100 and say so when there are more; the datacenters a saved instance's nodes name are always offered.
 *
 * Choosing another engine on a new instance clears the role of every node and puts the topology back on `Standalone` when the new
 * engine has not the one chosen; the replica set name is there only for a MongoDB replica set.
 */
export const InstanceForm = ({ current, ...props }: InstanceFormProps) => {
  const datacenters = useDatacenterOptions()

  if (datacenters.failed) return <FormError message={DATACENTER_OPTIONS_UNAVAILABLE} />

  if (datacenters.page === undefined) return <Loading label="Loading the datacenters…" />

  return <Fields {...props} datacenters={datacenters.page} saved={current ?? []} />
}

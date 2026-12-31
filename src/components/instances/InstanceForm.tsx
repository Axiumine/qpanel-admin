import { zodResolver } from '@hookform/resolvers/zod'
import type { ReactElement, Ref } from 'react'
import { useEffect, useState } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'

import { EnvironmentsField } from '@/components/instances/EnvironmentsField'
import { NodeFields } from '@/components/instances/NodeFields'
import type { ListedServer, SavedServer } from '@/components/instances/NodeServerFields'
import { ParamFields } from '@/components/instances/ParamFields'
import { ContentError } from '@/components/ui/ErrorToast'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { Loading } from '@/components/ui/Loading'
import { SelectField } from '@/components/ui/SelectField'
import { SwitchField } from '@/components/ui/SwitchField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { DATACENTER_OPTIONS_UNAVAILABLE } from '@/datacenters/messages'
import { useDatacenterOptions, withSaved } from '@/datacenters/options'
import type { Option, OptionsPage } from '@/domains/options'
import { moreThanListed } from '@/domains/options'
import {
  ENGINE_LABEL,
  ENGINE_TOPOLOGIES,
  ENGINES,
  hasSrvHost,
  hasTopology,
  nameFieldOf,
  topologyLabel
} from '@/instances/engines'
import { INSTANCE_NAME_TAKEN } from '@/instances/messages'
import type { NodeRoleOption } from '@/instances/nodeRoles'
import { nodeRolesOf } from '@/instances/nodeRoles'
import type { InstanceFormInput, InstanceFormValues } from '@/instances/schemas'
import { instanceSchemaFor } from '@/instances/schemas'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

export interface InstanceFormProps {
  /** What the form starts with: the instance being edited, or the defaults of a new one. */
  initial: InstanceFormInput
  /** The datacenters a saved instance's nodes name, so that they are offered even when the picker's page lacks them. */
  current?: readonly Option[] | undefined
  /** The servers a saved instance's nodes name, so that they are offered even when a picker's page lacks them. */
  currentServers?: readonly SavedServer[] | undefined
  /** The names of the application databases a saved instance has: a Redis Cluster takes database `0` only. */
  databases?: readonly string[] | undefined
  /** An instance keeps its engine: the edit form shows it and does not offer it. */
  engineLocked: boolean
  submitLabel: string
  /** The link that leaves the form, back to the list or to the instance: it is drawn as an icon button, so it holds the cancel icon. */
  cancel: ReactElement
  /** Saves the instance and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: InstanceFormValues) => Promise<string | null>
  /** The form itself: where a + opens it, `focusFirstField`. */
  ref?: Ref<HTMLFormElement> | undefined
}

interface FieldsProps extends Omit<InstanceFormProps, 'current'> {
  datacenters: OptionsPage
  saved: readonly Option[]
}

/** The Redis database indexes that a Redis Cluster does not have, in number order. */
const beyondCluster = (databases: readonly string[]): readonly string[] =>
  databases.filter((name) => name !== '0').toSorted((left, right) => Number(left) - Number(right))

const Fields = ({
  initial,
  datacenters,
  saved,
  currentServers,
  databases = [],
  engineLocked,
  submitLabel,
  cancel,
  onSave,
  ref
}: FieldsProps) => {
  // The servers the nodes' pickers have listed: the schema judges a blank IP against them. Never drawn from, so not a state.
  const [listed] = useState(() => new Map<string, ListedServer>())
  const [schema] = useState(() => instanceSchemaFor(listed))
  // Made once, so that the effect of a node's row runs when its list changes and not at every draw.
  const [listServer] = useState(() => (server: ListedServer) => {
    listed.set(server.id, server)
  })

  const form = useForm<InstanceFormInput, unknown, InstanceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial
  })
  const {
    register,
    handleSubmit,
    setError,
    control,
    setValue,
    getValues,
    formState: { errors, isSubmitting }
  } = form
  const report = useSaveFailure(
    takenField(INSTANCE_NAME_TAKEN, (error) => {
      setError('name', error)
    })
  )

  const engine = useWatch({ control, name: 'engine' })
  const topology = useWatch({ control, name: 'topology' })
  const named = nameFieldOf(engine, topology)
  // Only a move to a cluster is warned about: an instance that is one already is as it was saved.
  const stranded = engine === 'REDIS' && topology === 'CLUSTER' && initial.topology !== 'CLUSTER' ? beyondCluster(databases) : []

  // A topology the engine does not have (the admin chose another engine) goes back to the one every engine has.
  useEffect(() => {
    if (!hasTopology(engine, topology)) setValue('topology', 'STANDALONE')
  }, [engine, topology, setValue])

  // Clears the role of every node that has none of these: with no list, every role.
  const clearRoles = (offered?: readonly NodeRoleOption[]) => {
    getValues('nodes').forEach((node, index) => {
      if (offered?.some((option) => option.value === node.nodeRole) !== true) setValue(`nodes.${index}.nodeRole`, '')
    })
  }

  // Each engine has roles and names of its own, so what was chosen for one engine means nothing on another.
  const changeEngine = () => {
    clearRoles()
    setValue('replicaSetName', '')
  }

  // A role the new topology does not offer means nothing there.
  const changeTopology = () => {
    clearRoles(nodeRolesOf(getValues('engine'), getValues('topology')))
  }

  const submit = handleSubmit(async (values) => {
    report(await onSave(values))
  })

  return (
    <FormProvider {...form}>
      <form ref={ref} onSubmit={submit} noValidate className="flex flex-col gap-4">
        <FormCorner>
          <IconButton asChild label="Cancel instance form">
            {cancel}
          </IconButton>
        </FormCorner>
        <div className="flex flex-col gap-6">
          <div className="field-grid">
            <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
            {engineLocked ? (
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium">Engine</span>
                <span className="text-sm">{ENGINE_LABEL[engine]}</span>
                <p className="text-xs text-ink-muted">An instance keeps its engine.</p>
              </div>
            ) : (
              <SelectField label="Engine" error={errors.engine?.message} {...register('engine', { onChange: changeEngine })}>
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
            <SelectField
              label="Topology"
              error={errors.topology?.message}
              {...register('topology', { onChange: changeTopology })}
            >
              {ENGINE_TOPOLOGIES[engine].map((name) => (
                <option key={name} value={name}>
                  {topologyLabel(engine, name)}
                </option>
              ))}
            </SelectField>
            {stranded.length === 0 ? null : (
              <p role="alert" className="rounded-box border border-warning bg-warning/15 px-3 py-2 text-sm">
                A Redis Cluster has database 0 only. This instance has databases under other indexes ({stranded.join(', ')}):
                they cannot be used once it is a cluster.
              </p>
            )}
            {named === null ? null : (
              <TextField
                label={named.label}
                autoComplete="off"
                hint={named.hint}
                error={errors.replicaSetName?.message}
                {...register('replicaSetName')}
              />
            )}
            <div className="col-span-full flex flex-wrap items-start gap-x-8 gap-y-4">
              <EnvironmentsField error={errors.environments?.message} {...register('environments')} />
              <SwitchField label="Uses TLS" {...register('tls')} />
            </div>
            {hasSrvHost(engine) ? (
              <TextField
                label="SRV host"
                autoComplete="off"
                hint="Optional. The SRV record host of a mongodb+srv connection."
                error={errors.srvHost?.message}
                {...register('srvHost')}
              />
            ) : null}
            <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
          </div>
          <NodeFields
            datacenters={withSaved(datacenters, saved)}
            datacentersHint={moreThanListed(datacenters)}
            servers={currentServers}
            onServerListed={listServer}
          />
          <ParamFields />
        </div>
        <SaveButton label={submitLabel} disabled={isSubmitting} />
      </form>
    </FormProvider>
  )
}

/**
 * The instance form, for a new instance and for an existing one. It first reads the datacenters the nodes' pickers offer: the form is
 * drawn once they are there, because a `<select>` that starts on a saved value needs its options in place when react-hook-form sets
 * it. The pickers list at most 100 and say so when there are more; the datacenters a saved instance's nodes name are always offered.
 *
 * Choosing another engine on a new instance clears the role of every node and the replica set or master name, and puts the topology back
 * on `Standalone` when the new engine has not the one chosen. Choosing another topology clears the roles it does not offer. The name is
 * there for a MongoDB replica set ("Replica set name") and Redis Sentinel ("Master name") only, the SRV host for MongoDB only.
 */
export const InstanceForm = ({ current, ...props }: InstanceFormProps) => {
  const datacenters = useDatacenterOptions()

  if (datacenters.failed) return <ContentError message={DATACENTER_OPTIONS_UNAVAILABLE} />

  if (datacenters.page === undefined) return <Loading label="Loading the datacenters…" />

  return <Fields {...props} datacenters={datacenters.page} saved={current ?? []} />
}

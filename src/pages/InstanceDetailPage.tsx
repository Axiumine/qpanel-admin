import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstanceDocument } from '@/api/operations/adminResource/dbInstance'
import { DeleteDbInstanceDocument } from '@/api/operations/adminResource/deleteDbInstance'
import { AppDatabases } from '@/components/databases/AppDatabases'
import { InstanceAccounts } from '@/components/instances/InstanceAccounts'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconTrash } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { ENGINE_LABEL, hasSrvHost, nameFieldOf, topologyLabel } from '@/instances/engines'
import { environmentsText } from '@/instances/labels'
import { instanceDeleteFailure, instanceLoadFailure } from '@/instances/messages'
import { nodeRoleText } from '@/instances/nodeRoles'
import { dayOf, EMPTY_CELL } from '@/lib/format'

/** The route of this page, for its params. */
const route = getRouteApi('/app/instances/$id')

/**
 * `/instances/$id`: one database instance with every field, its nodes, its parameters, its management accounts and its application
 * databases, and what can be done to it: edit, delete. Always asked of the service (`network-only`).
 *
 * The delete is asked first, and says what goes with the instance: its nodes and its accounts, passwords included. An application database
 * that still uses the instance refuses it (`CONFLICT`). Below the details hang the accounts (`InstanceAccounts`) and the databases with
 * their users (`AppDatabases`), added, rewritten and deleted in place; every change is followed by a new read of the instance. No password
 * is ever read here: `hasPassword`, and of each account and user its masked password field and its "Connection" panel, are all there is.
 */
export const InstanceDetailPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const editParams = { id }
  const client = useClient()
  const router = useRouter()
  const [failure, setFailure] = useState<string | null>(null)
  const [{ data, error }, reexecute] = useQuery({
    query: DbInstanceDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const refresh = () => {
    reexecute()
  }

  const remove = async () => {
    const result = await client.mutation(DeleteDbInstanceDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteDbInstance === true) {
      await router.navigate({ to: '/instances' })
      return
    }

    setFailure(instanceDeleteFailure(result.error))
  }

  const saved = data?.dbInstance

  if (saved === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Instance</h1>
        {error === undefined ? <Loading label="Loading the instance…" /> : <FormError message={instanceLoadFailure(error)} />}
      </div>
    )
  }

  const named = nameFieldOf(saved.engine, saved.topology)
  const lines: readonly (readonly [string, string])[] = [
    ['Engine', ENGINE_LABEL[saved.engine]],
    ['Version', saved.version ?? EMPTY_CELL],
    ['Topology', topologyLabel(saved.engine, saved.topology)],
    ...(named === null || saved.replicaSetName == null ? [] : ([[named.label, saved.replicaSetName]] as const)),
    ['Environments', environmentsText(saved.environments)],
    ['TLS', saved.tls ? 'Yes' : 'No'],
    ...(hasSrvHost(saved.engine) ? ([['SRV host', saved.srvHost ?? EMPTY_CELL]] as const) : []),
    ['Notes', saved.notes ?? EMPTY_CELL]
  ]
  const params = Object.entries(saved.params)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{saved.name}</h1>
          <Badge tone="brand">{ENGINE_LABEL[saved.engine]}</Badge>
        </div>
        <div className="flex gap-2">
          <IconButton asChild label="Edit instance">
            <Link to="/instances/$id/edit" params={editParams}>
              <IconPen />
            </Link>
          </IconButton>
          <ConfirmDialog
            trigger={
              <IconButton variant="danger" label="Delete instance">
                <IconTrash />
              </IconButton>
            }
            title="Delete this instance?"
            description="Deleting this instance also deletes its nodes and its management accounts, with their stored passwords. This cannot be undone."
            confirmLabel="Delete instance"
            confirmIcon={<IconTrash />}
            cancelLabel="Cancel deletion"
            onConfirm={() => void remove()}
          />
        </div>
      </div>

      {failure === null ? null : <FormError message={failure} />}

      <section aria-label="Details" className="rounded-box border border-line bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Details</h2>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {lines.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="text-sm break-words whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Nodes" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Nodes</h2>
        <div className="overflow-x-auto rounded-box border border-line bg-surface">
          <table aria-label="Instance nodes" className="w-full text-left text-sm">
            <thead>
              <tr>
                <th scope="col" className="border-b border-line px-3 py-2 font-semibold">
                  Datacenter
                </th>
                <th scope="col" className="border-b border-line px-3 py-2 font-semibold">
                  Host
                </th>
                <th scope="col" className="border-b border-line px-3 py-2 font-semibold">
                  Port
                </th>
                <th scope="col" className="border-b border-line px-3 py-2 font-semibold">
                  Role
                </th>
              </tr>
            </thead>
            <tbody>
              {saved.nodes.map((node) => (
                <tr key={node.id} className="border-b border-line last:border-b-0">
                  <td className="px-3 py-2">{node.datacenterName}</td>
                  <td className="px-3 py-2">{node.host}</td>
                  <td className="px-3 py-2">{node.port}</td>
                  <td className="px-3 py-2">{node.nodeRole == null ? EMPTY_CELL : nodeRoleText(saved.engine, node.nodeRole)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {params.length === 0 ? null : (
        <section aria-label="Parameters" className="rounded-box border border-line bg-surface p-6">
          <h2 className="mb-4 text-lg font-semibold">Parameters</h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {params.map(([key, value]) => (
              <div key={key}>
                <dt className="text-xs text-ink-muted">{key}</dt>
                <dd className="text-sm break-words">{String(value)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <InstanceAccounts instance={{ id: saved.id, engine: saved.engine }} accounts={saved.accounts} onChanged={refresh} />

      <AppDatabases
        instance={{ id: saved.id, engine: saved.engine, topology: saved.topology }}
        databases={saved.appDatabases}
        onChanged={refresh}
      />

      <p className="text-xs text-ink-muted">
        Created {dayOf(saved.createdAt)}. Last changed {dayOf(saved.updatedAt)}.
      </p>
    </div>
  )
}

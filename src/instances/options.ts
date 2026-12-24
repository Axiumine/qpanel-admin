import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DbInstanceOptionsDocument } from '@/api/operations/adminResource/dbInstanceOptions'
import { InstanceDatabasesDocument } from '@/api/operations/adminResource/instanceDatabases'
import { NodeServersDocument } from '@/api/operations/adminResource/nodeServers'
import type { OptionsQuery } from '@/domains/options'
import { ENGINE_LABEL } from '@/instances/engines'

/** The instances, by name, each with its engine so that two with the same name are told apart. Always from the service (`network-only`), as every picker. */
export const useInstanceOptions = (): OptionsQuery => {
  const [{ data, error }] = useQuery({
    query: DbInstanceOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const instances = data?.dbInstances

  return {
    page:
      instances === undefined
        ? undefined
        : {
            options: instances.items.map((item) => ({ id: item.id, label: `${item.name} (${ENGINE_LABEL[item.engine]})` })),
            total: instances.total
          },
    failed: error !== undefined
  }
}

/**
 * The application databases of one instance with their users, and its engine: what the forms of a subdomain's database users choose
 * from. Nothing is asked while no instance is chosen (`id` is `''`). `reload` asks again, for a database that was just made.
 *
 * `instance` is the answer for **this** `id` only: while another instance is being asked, urql still hands over the data of the one
 * asked before, and a form must not offer the databases of an instance that is no longer the chosen one.
 */
export const useInstanceDatabases = (id: string) => {
  const [{ data, error }, reexecute] = useQuery({
    query: InstanceDatabasesDocument,
    variables: { id },
    pause: id === '',
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  return {
    instance: data?.dbInstance.id === id ? data.dbInstance : undefined,
    failed: error !== undefined,
    reload: () => {
      reexecute()
    }
  }
}

/**
 * The servers of one datacenter, each with its addresses: what the form of a node chooses from. Nothing is asked while no
 * datacenter is chosen (`idDatacenter` is `''`). A component that uses this is keyed by the datacenter, so an answer is never
 * that of the one chosen before.
 */
export const useNodeServers = (idDatacenter: string) => {
  const [{ data, error }] = useQuery({
    query: NodeServersDocument,
    variables: { idDatacenter },
    pause: idDatacenter === '',
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  return { servers: data?.servers, failed: error !== undefined }
}

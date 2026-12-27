import { getRouteApi, Link } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { SshServerDocument } from '@/api/operations/adminResource/sshServer'
import { UpdateServerDocument } from '@/api/operations/adminResource/updateServer'
import { ServerEditForm } from '@/components/servers/ServerEditForm'
import { ServerHardwareCard } from '@/components/servers/ServerHardwareCard'
import { SshAddressesCard } from '@/components/ssh/SshAddressesCard'
import { SshEndpointCard } from '@/components/ssh/SshEndpointCard'
import { SshHostKeysCard } from '@/components/ssh/SshHostKeysCard'
import { SshUsers } from '@/components/ssh/SshUsers'
import { SystemUsers } from '@/components/systemUsers/SystemUsers'
import { DetailsSection } from '@/components/ui/Details'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconGlobe, IconPen, IconShield, IconSwap } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { useOneEditor } from '@/lib/useOneEditor'
import { SERVER_ADDRESS_GROUPS } from '@/servers/addresses'
import { SERVER_GONE, serverUpdateFailure } from '@/servers/messages'
import type { ServerFormValues } from '@/servers/schemas'
import { SERVER_LOAD_UNAVAILABLE } from '@/ssh/messages'

/** The route of this page, for its params. */
const route = getRouteApi('/app/servers/$id')

/** The icon before each address list, by the group it is in. */
const GROUP_ICONS = { 'Public IPs': <IconGlobe />, 'Private IPs': <IconShield />, 'Floating IPs': <IconSwap /> }

/**
 * `/servers/$id`: one server, edited here (`ServerEditForm`, the form of its datacenter's page), its IP addresses and how it is reached over SSH: the SSH address, the knock and the route (`SshEndpointCard`), its other
 * addresses (`SshAddressesCard`), its host keys (`SshHostKeysCard`), the accounts of its operating system (`SystemUsers`), and the
 * users who log in with their secrets, keys and commands (`SshUsers`). Always asked of the service (`network-only`), and asked again after every
 * change. A server that is gone (`NOT_FOUND`) says so and shows nothing else.
 */
export const ServerDetailPage = () => {
  const { id } = route.useParams()
  const [{ data, error }, reexecute] = useQuery({
    query: SshServerDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const server = data?.server
  const client = useClient()

  const reload = () => {
    reexecute()
  }
  /** The server whose form is open, by id: the page of another one starts with none. */
  const { editor, open, close, done } = useOneEditor<string>(reload)

  if (server === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Server</h1>
        {error === undefined ? (
          <Loading label="Loading the server…" />
        ) : (
          <ContentError message={codeOf(error) === ERROR_CODE.notFound ? SERVER_GONE : SERVER_LOAD_UNAVAILABLE} cause={error} />
        )}
      </div>
    )
  }

  const update = async (input: ServerFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateServerDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateServer === undefined) return serverUpdateFailure(result.error)

    done()
    return null
  }

  const reverseDns = new Map(server.publicReverseDns.map(({ address, name }) => [address, name]))
  /** An address with its reverse DNS name after it, when it has one. */
  const written = (address: string) => {
    const name = reverseDns.get(address)

    return name === undefined ? address : `${address} (${name})`
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{server.name}</h1>
          <IconButton
            label="Edit server"
            onClick={() => {
              open(server.id)
            }}
          >
            <IconPen />
          </IconButton>
        </div>
        <p className="text-sm text-ink-muted">
          {'Server of '}
          <Link to="/datacenters/$id" params={{ id: server.idDatacenter }} className="text-brand underline">
            {server.datacenterName}
          </Link>
        </p>
        {server.notes ? (
          <div className="text-sm">
            <NoteText>{server.notes}</NoteText>
          </div>
        ) : null}
      </div>

      {editor === server.id ? (
        <div role="group" aria-label={`Server ${server.name}`} className="rounded-box border border-line bg-surface p-4">
          <ServerEditForm key={server.id} server={server} onSave={update} onCancel={close} />
        </div>
      ) : null}

      <ServerHardwareCard server={server} />

      <div className="card-grid wide-editor">
        {/* A group with no address says nothing; in one that has some, the other family says it has none. */}
        {SERVER_ADDRESS_GROUPS.filter(({ lists }) => lists.some(([list]) => server[list].length > 0)).map(({ title, lists }) => (
          <DetailsSection
            key={title}
            title={title}
            keepsLines
            lines={lists.map(([list, label]) => [
              label,
              server[list].map(title === 'Public IPs' ? written : String).join('\n') || 'None',
              GROUP_ICONS[title]
            ])}
          />
        ))}
        <SshEndpointCard idServer={server.id} endpoint={server.sshEndpoint ?? null} onChanged={reload} />
        {/* An address belongs to an SSH endpoint: with none, there is nothing to add it to. */}
        {server.sshEndpoint == null ? null : (
          <SshAddressesCard idServer={server.id} addresses={server.sshAddresses} onChanged={reload} />
        )}
        <SshHostKeysCard
          idServer={server.id}
          keys={server.sshHostKeys}
          hosts={server.sshEndpoint == null ? [] : [server.sshEndpoint, ...server.sshAddresses]}
          onChanged={reload}
        />
      </div>
      <SystemUsers server={server} onChanged={reload} />
      <SshUsers server={server} onChanged={reload} />
    </div>
  )
}

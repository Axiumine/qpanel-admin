import { getRouteApi, Link } from '@tanstack/react-router'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { SshServerDocument } from '@/api/operations/adminResource/sshServer'
import { ServerHardwareCard } from '@/components/servers/ServerHardwareCard'
import { SshAddressesCard } from '@/components/ssh/SshAddressesCard'
import { SshEndpointCard } from '@/components/ssh/SshEndpointCard'
import { SshHostKeysCard } from '@/components/ssh/SshHostKeysCard'
import { SshUsers } from '@/components/ssh/SshUsers'
import { DetailsSection } from '@/components/ui/Details'
import { FormError } from '@/components/ui/FormError'
import { IconGlobe, IconShield, IconSwap } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { SERVER_ADDRESS_GROUPS } from '@/servers/addresses'
import { SERVER_GONE } from '@/servers/messages'
import { SERVER_LOAD_UNAVAILABLE } from '@/ssh/messages'

/** The route of this page, for its params. */
const route = getRouteApi('/app/servers/$id')

/** The icon before each address list, by the group it is in. */
const GROUP_ICONS = { 'Public IPs': <IconGlobe />, 'Private IPs': <IconShield />, 'Floating IPs': <IconSwap /> }

/**
 * `/servers/$id`: one server, its IP addresses and how it is reached over SSH: the SSH address, the knock and the route (`SshEndpointCard`), its other
 * addresses (`SshAddressesCard`), its host keys (`SshHostKeysCard`), and the users who log in with their secrets, keys and commands
 * (`SshUsers`). Always asked of the service (`network-only`), and asked again after every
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

  if (server === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Server</h1>
        {error === undefined ? (
          <Loading label="Loading the server…" />
        ) : (
          <FormError message={codeOf(error) === ERROR_CODE.notFound ? SERVER_GONE : SERVER_LOAD_UNAVAILABLE} />
        )}
      </div>
    )
  }

  const reload = () => {
    reexecute()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{server.name}</h1>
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

      <div className="card-grid wide-editor">
        {/* A group with no address says nothing; in one that has some, the other family says it has none. */}
        {SERVER_ADDRESS_GROUPS.filter(({ lists }) => lists.some(([list]) => server[list].length > 0)).map(({ title, lists }) => (
          <DetailsSection
            key={title}
            title={title}
            keepsLines
            lines={lists.map(([list, label]) => [label, server[list].join('\n') || 'None', GROUP_ICONS[title]])}
          />
        ))}
        <ServerHardwareCard server={server} />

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
      <SshUsers server={server} onChanged={reload} />
    </div>
  )
}

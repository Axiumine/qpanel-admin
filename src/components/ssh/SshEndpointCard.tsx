import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DeleteSshEndpointDocument } from '@/api/operations/adminResource/deleteSshEndpoint'
import { SetSshEndpointDocument } from '@/api/operations/adminResource/setSshEndpoint'
import { SshEndpointForm } from '@/components/ssh/SshEndpointForm'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconTrash, IconX } from '@/components/ui/icons'
import { EMPTY_CELL } from '@/lib/format'
import { useToasts } from '@/lib/toasts'
import { describeHop, describeKnock } from '@/ssh/describe'
import { endpointToFormInput } from '@/ssh/form'
import { endpointDeleteFailure, endpointSaveFailure } from '@/ssh/messages'
import type { SshEndpoint } from '@/ssh/outputs'
import type { EndpointFormValues } from '@/ssh/schemas'

const Knock = ({ ports }: { ports: SshEndpoint['knockSequence'] }) =>
  ports.length === 0 ? EMPTY_CELL : <span className="font-mono">{describeKnock(ports)}</span>

/** The hosts passed through, in order, each a link to its page. */
const Route = ({ jumps }: { jumps: SshEndpoint['jumps'] }) =>
  jumps.length === 0 ? (
    'Directly'
  ) : (
    <ol className="flex list-inside list-decimal flex-col">
      {jumps.map((hop) => (
        <li key={hop.idServer}>
          <Link to="/servers/$id" params={{ id: hop.idServer }} className="text-brand underline">
            {hop.serverName}
          </Link>
          <span className="ml-2 font-mono">{describeHop(hop)}</span>
        </li>
      ))}
    </ol>
  )

const Details = ({ endpoint }: { endpoint: SshEndpoint }) => {
  const knocking: readonly (readonly [string, ReactNode])[] =
    endpoint.knockSequence.length === 0
      ? []
      : [
          ['Closing knock', <Knock key="close" ports={endpoint.knockCloseSequence} />],
          ['Pause between knocks', endpoint.knockDelayMs == null ? EMPTY_CELL : `${String(endpoint.knockDelayMs)} ms`],
          [
            'Port stays open for',
            endpoint.knockOpenSeconds == null ? EMPTY_CELL : `${String(endpoint.knockOpenSeconds)} seconds`
          ]
        ]
  const lines: readonly (readonly [string, ReactNode])[] = [
    ['Host', endpoint.host],
    ['SSH port', String(endpoint.port)],
    ['Reached', <Route key="route" jumps={endpoint.jumps} />],
    ['Port knocking', <Knock key="knock" ports={endpoint.knockSequence} />],
    ...knocking
  ]

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {lines.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-ink-muted">{label}</dt>
          <dd className="text-sm break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

interface SshEndpointCardProps {
  idServer: string
  endpoint: SshEndpoint | null
  /** Called after the endpoint was written or deleted: the page asks the service for the server again. */
  onChanged: () => void
}

/** Where a server is reached over SSH: the address, the hosts passed through and the knock, written and deleted here. */
export const SshEndpointCard = ({ idServer, endpoint, onChanged }: SshEndpointCardProps) => {
  const client = useClient()
  const toasts = useToasts()
  const [editing, setEditing] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)

  const save = async (input: EndpointFormValues): Promise<string | null> => {
    const result = await client.mutation(SetSshEndpointDocument, { idServer, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.setSshEndpoint === undefined) return endpointSaveFailure(result.error)

    setEditing(false)
    onChanged()
    return null
  }

  const remove = async () => {
    const result = await client.mutation(DeleteSshEndpointDocument, { idServer }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSshEndpoint !== true) {
      setRefusal(endpointDeleteFailure(result.error))
      return
    }

    setRefusal(null)
    toasts.show({ message: 'Deleted the SSH address.' })
    onChanged()
  }

  return (
    <section aria-label="SSH address" className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">SSH address</h2>
        {editing ? (
          <IconButton
            label="Cancel SSH address form"
            tooltip="Cancel"
            onClick={() => {
              setEditing(false)
            }}
          >
            <IconX />
          </IconButton>
        ) : (
          <div className="flex gap-2">
            <IconButton
              label={endpoint === null ? 'Add SSH address' : 'Edit SSH address'}
              onClick={() => {
                setRefusal(null)
                setEditing(true)
              }}
            >
              {endpoint === null ? <IconPlus /> : <IconPen />}
            </IconButton>
            {endpoint === null ? null : (
              <ConfirmDialog
                trigger={
                  <IconButton variant="danger" label="Delete SSH address">
                    <IconTrash />
                  </IconButton>
                }
                title="Delete the SSH address?"
                description="The address, the knock and the route of this server will be deleted. Its users stay. This cannot be undone."
                confirmText="Delete"
                confirmLabel="Delete SSH address"
                confirmIcon={<IconTrash />}
                cancelLabel="Cancel deletion"
                onConfirm={() => void remove()}
              />
            )}
          </div>
        )}
      </div>
      {refusal === null ? null : <FormError message={refusal} />}
      {editing ? (
        <SshEndpointForm idServer={idServer} initial={endpointToFormInput(endpoint)} onSave={save} />
      ) : endpoint === null ? (
        <p className="text-sm text-ink-muted">No SSH address yet.</p>
      ) : (
        <Details endpoint={endpoint} />
      )}
    </section>
  )
}

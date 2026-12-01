import type { ServerSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateServerDocument } from '@/api/operations/adminResource/createServer'
import { DeleteServerDocument } from '@/api/operations/adminResource/deleteServer'
import { ServersDocument } from '@/api/operations/adminResource/servers'
import { UpdateServerDocument } from '@/api/operations/adminResource/updateServer'
import { ServerForm } from '@/components/servers/ServerForm'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconKey, IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { Pagination } from '@/components/ui/Pagination'
import { dayOf } from '@/lib/format'
import { useToasts } from '@/lib/toasts'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'
import { EMPTY_SERVER, serverToFormInput } from '@/servers/form'
import { serverCreateFailure, serverDeleteFailure, SERVERS_LOAD_UNAVAILABLE, serverUpdateFailure } from '@/servers/messages'
import type { ServerFormValues } from '@/servers/schemas'

interface Row {
  readonly id: string
  readonly name: string
  readonly notes?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** What each column sorts servers by, by column id. The actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, ServerSortField>>> = {
  name: 'NAME',
  createdAt: 'CREATED_AT'
}

/** The one form that is open: a new server's, or that of the server being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly server: Row }

/**
 * The servers of one datacenter: the machines a service can run on. A table, a page at a time, sorted by the service; a server is added,
 * edited or deleted in place, with one form open at a time. A server that still runs a service, or that another server is reached
 * through, cannot be deleted. A server's name, and its key button, open its page (`/servers/$id`: SSH access). Every change is followed
 * by a new read, which always asks the service (`network-only`).
 */
export const DatacenterServers = ({ idDatacenter }: { idDatacenter: string }) => {
  const client = useClient()
  const { sort, onSort, page, setPage } = useSortedPaging<ServerSortField>()
  const [editor, setEditor] = useState<Editor | null>(null)
  /** Why the last delete was refused. One that worked is said in a toast. */
  const [refusal, setRefusal] = useState<string | null>(null)
  const toasts = useToasts()

  const [{ data, error }, reexecute] = useQuery({
    query: ServersDocument,
    variables: { idDatacenter, sort: [...sort], limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const open = (next: Editor) => {
    setRefusal(null)
    setEditor(next)
  }

  const close = () => {
    setEditor(null)
  }

  const saved = () => {
    setEditor(null)
    reexecute()
  }

  const create = async (values: ServerFormValues): Promise<string | null> => {
    const input = { idDatacenter, ...values }
    const result = await client.mutation(CreateServerDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createServer === undefined) return serverCreateFailure(result.error)

    saved()
    return null
  }

  const update = async (id: string, input: ServerFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateServerDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateServer === undefined) return serverUpdateFailure(result.error)

    saved()
    return null
  }

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteServerDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteServer !== true) {
      setRefusal(serverDeleteFailure(result.error))
      return
    }

    setRefusal(null)
    toasts.show({ message: `Deleted ${row.name}.` })
    reexecute()
  }

  const columns = column.columns([
    column.accessor('name', {
      header: 'Name',
      cell: (info) => {
        const { notes } = info.row.original

        return (
          <div className="flex flex-col">
            <Link to="/servers/$id" params={{ id: info.row.original.id }} className="text-brand underline">
              {info.getValue()}
            </Link>
            {notes ? <NoteText>{notes}</NoteText> : null}
          </div>
        )
      }
    }),
    column.accessor('createdAt', { header: 'Created', cell: (info) => dayOf(info.getValue()) }),
    column.display({
      id: 'actions',
      header: 'Actions',
      cell: (info) => {
        const row = info.row.original

        return (
          <div className="flex gap-2">
            <IconButton asChild label={`SSH access of ${row.name}`} tooltip="SSH access">
              <Link to="/servers/$id" params={{ id: row.id }}>
                <IconKey />
              </Link>
            </IconButton>
            <IconButton
              label={`Edit server ${row.name}`}
              tooltip="Edit server"
              onClick={() => {
                open({ kind: 'edit', server: row })
              }}
            >
              <IconPen />
            </IconButton>
            <ConfirmDialog
              trigger={
                <IconButton variant="danger" label={`Delete server ${row.name}`} tooltip="Delete server">
                  <IconTrash />
                </IconButton>
              }
              title="Delete this server?"
              description={`${row.name} will be deleted. This cannot be undone.`}
              confirmText="Delete"
              confirmLabel="Delete server"
              confirmIcon={<IconTrash />}
              cancelLabel="Cancel deletion"
              onConfirm={() => void remove(row)}
            />
          </div>
        )
      }
    })
  ])

  const servers = data?.servers

  return (
    <section aria-label="Servers" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Servers</h2>
        <IconButton
          variant="primary"
          label="Add server"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div role="group" aria-label="New server" className="rounded-box border border-line bg-surface p-4">
          <ServerForm initial={EMPTY_SERVER} submitLabel="Save new server" onSave={create} onCancel={close} />
        </div>
      ) : null}
      {editor?.kind === 'edit' ? (
        <div role="group" aria-label={`Server ${editor.server.name}`} className="rounded-box border border-line bg-surface p-4">
          <ServerForm
            key={editor.server.id}
            initial={serverToFormInput(editor.server)}
            submitLabel="Save server"
            onSave={(values) => update(editor.server.id, values)}
            onCancel={close}
          />
        </div>
      ) : null}

      {refusal === null ? null : <FormError message={refusal} />}
      {error === undefined ? null : <FormError message={SERVERS_LOAD_UNAVAILABLE} />}

      {servers === undefined && error === undefined ? <Loading label="Loading the servers…" /> : null}

      {servers === undefined ? null : (
        <>
          <DataTable
            label="Servers"
            columns={columns}
            rows={servers.items}
            sort={sort}
            sortFields={SORT_FIELDS}
            onSort={onSort}
          />
          {servers.items.length === 0 ? <p className="text-sm text-ink-muted">No servers yet.</p> : null}
          <Pagination page={page} shown={servers.items.length} total={servers.total} onPageChange={setPage} />
        </>
      )}
    </section>
  )
}

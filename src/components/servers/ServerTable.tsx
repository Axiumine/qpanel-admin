import type { ServerSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import type { CombinedError } from 'urql'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DeleteServerDocument } from '@/api/operations/adminResource/deleteServer'
import { UpdateServerDocument } from '@/api/operations/adminResource/updateServer'
import { ServerEditForm } from '@/components/servers/ServerEditForm'
import { columnHelper } from '@/components/ui/DataTable'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconKey, IconPen } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { PagedTable } from '@/components/ui/PagedTable'
import { dayOf, EMPTY_CELL, formatNumber } from '@/lib/format'
import { useToasts } from '@/lib/toasts'
import type { useOneEditor } from '@/lib/useOneEditor'
import type { useSortedPaging } from '@/lists/useSortedPaging'
import { allDisks, diskText } from '@/servers/hardware'
import { SERVER_FILTERS, SERVER_SORT_FIELDS, type ServerRow } from '@/servers/list'
import { serverDeleteFailure, SERVERS_LOAD_UNAVAILABLE, serverUpdateFailure } from '@/servers/messages'
import type { ServerFormValues } from '@/servers/schemas'

const column = columnHelper<ServerRow>()

/** The first disk of a server, and under it what all of its disks hold together, those in RAID groups with them. */
const DisksCell = ({ disks }: { disks: ServerRow['disks'] }) => {
  const [first] = disks

  if (first === undefined) return EMPTY_CELL

  const total = disks.reduce((sum, { sizeGb }) => sum + sizeGb, 0)

  return (
    <div className="flex flex-col">
      <span>{diskText(first)}</span>
      <span className="text-xs text-ink-muted">{`${formatNumber(total)} GB total`}</span>
    </div>
  )
}

/** The one form that is open where servers are listed: a new server's, or that of the server being edited. */
export type ServerEditor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly server: ServerRow }

interface ServerTableProps {
  /** The page the service answered, once it has. */
  list: { readonly items: readonly ServerRow[]; readonly total: number } | undefined
  error: CombinedError | undefined
  fetching: boolean
  /** Asks the service for the page again: after a failure, and after every change. */
  reread: () => void
  /** The sort, the column filters and the page the list is asked with. */
  paging: ReturnType<typeof useSortedPaging<ServerSortField>>
  /** The one open form of what holds the table (`useOneEditor`). */
  editing: ReturnType<typeof useOneEditor<ServerEditor>>
  /** Whether each line names the datacenter of its server: where the list spans several. */
  withDatacenter?: boolean
}

/**
 * Servers as a table, a page at a time, sorted and filtered by the service, with the form of the server being edited above it. A server
 * that still runs a service, or that another server is reached through, cannot be deleted. A server's name, and its key button, open its
 * page (`/servers/$id`: SSH access). Every change is followed by a new read (`reread`). The same on a datacenter's page and a provider's.
 */
export const ServerTable = ({ list, error, fetching, reread, paging, editing, withDatacenter = false }: ServerTableProps) => {
  const client = useClient()
  const toasts = useToasts()
  const { sort, onSort, page, setPage, filters, onFilter } = paging
  /** A refused delete is said in a toast, and so is one that worked. */
  const { editor, report, open, close, done } = editing

  const update = async (id: string, input: ServerFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateServerDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateServer === undefined) return serverUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (row: ServerRow) => {
    const result = await client.mutation(DeleteServerDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteServer !== true) {
      report(serverDeleteFailure(result.error))
      return
    }

    report(null)
    toasts.show({ message: `Deleted ${row.name}.` })
    reread()
  }

  const columns = column.columns([
    column.accessor('isoImage', {
      header: 'ISO image',
      // The picture says which image it is; an image with no picture, by its name.
      cell: (info) => {
        const image = info.getValue()

        if (!image) return EMPTY_CELL

        return image.imageDataUrl ? (
          <img src={image.imageDataUrl} alt={image.name} title={image.name} className="size-8 object-contain" />
        ) : (
          image.name
        )
      }
    }),
    column.accessor('name', {
      header: 'Name',
      cell: (info) => {
        const { id, notes } = info.row.original

        return (
          <div className="flex flex-col">
            <Link to="/servers/$id" params={{ id }} className="text-brand underline">
              {info.getValue()}
            </Link>
            {notes ? <NoteText>{notes}</NoteText> : null}
          </div>
        )
      }
    }),
    ...(withDatacenter
      ? [
          column.accessor('datacenterName', {
            header: 'Datacenter',
            cell: (info) => (
              <Link to="/datacenters/$id" params={{ id: info.row.original.idDatacenter }} className="text-brand underline">
                {info.getValue()}
              </Link>
            )
          })
        ]
      : []),
    column.accessor('cpuCount', {
      header: 'CPUs',
      cell: (info) => {
        const cpus = info.getValue()

        return cpus == null ? EMPTY_CELL : formatNumber(cpus)
      }
    }),
    column.accessor('ramGb', {
      header: 'RAM',
      cell: (info) => {
        const ram = info.getValue()

        return ram == null ? EMPTY_CELL : `${formatNumber(ram)} GB`
      }
    }),
    column.accessor('disks', { header: 'Disks', cell: (info) => <DisksCell disks={allDisks(info.row.original)} /> }),
    column.accessor('createdAt', { header: 'Purchased', cell: (info) => dayOf(info.getValue()) }),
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
            <DeleteButton
              action="Delete server"
              label={`Delete server ${row.name}`}
              title="Delete this server?"
              description={`${row.name} will be deleted. This cannot be undone.`}
              onConfirm={() => void remove(row)}
            />
          </div>
        )
      }
    })
  ])

  return (
    <>
      {editor?.kind === 'edit' ? (
        <div role="group" aria-label={`Server ${editor.server.name}`} className="rounded-box border border-line bg-surface p-4">
          <ServerEditForm
            key={editor.server.id}
            server={editor.server}
            onSave={(values) => update(editor.server.id, values)}
            onCancel={close}
          />
        </div>
      ) : null}

      {error === undefined ? null : (
        <LoadFailure
          message={SERVERS_LOAD_UNAVAILABLE}
          cause={error}
          busy={fetching}
          onRetry={() => {
            reread()
          }}
        />
      )}

      {list === undefined && error === undefined ? <Loading label="Loading the servers…" /> : null}

      <PagedTable
        label="Servers"
        columns={columns}
        list={list}
        sort={sort}
        sortFields={SERVER_SORT_FIELDS}
        onSort={onSort}
        filters={SERVER_FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No servers yet."
      />
    </>
  )
}

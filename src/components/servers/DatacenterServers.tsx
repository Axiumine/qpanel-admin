import type { ServerFilter, ServerSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateServerDocument } from '@/api/operations/adminResource/createServer'
import { DeleteServerDocument } from '@/api/operations/adminResource/deleteServer'
import { ServersDocument } from '@/api/operations/adminResource/servers'
import { UpdateServerDocument } from '@/api/operations/adminResource/updateServer'
import { ServerEditForm } from '@/components/servers/ServerEditForm'
import { ServerForm } from '@/components/servers/ServerForm'
import { columnHelper } from '@/components/ui/DataTable'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconKey, IconPen, IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { PagedTable } from '@/components/ui/PagedTable'
import { focusFirstField } from '@/lib/focusFirstField'
import { dayOf, EMPTY_CELL, formatNumber } from '@/lib/format'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'
import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, NUMBER_FILTER, TEXT_FILTER, toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'
import type { ServerAddresses } from '@/servers/addresses'
import { EMPTY_SERVER } from '@/servers/form'
import { diskText, type Hardware } from '@/servers/hardware'
import { serverCreateFailure, serverDeleteFailure, SERVERS_LOAD_UNAVAILABLE, serverUpdateFailure } from '@/servers/messages'
import type { ServerFormValues } from '@/servers/schemas'

interface Row extends ServerAddresses {
  readonly id: string
  readonly name: string
  readonly notes?: string | null
  readonly cpuCount?: number | null
  readonly ramGb?: number | null
  readonly disks: Hardware['disks']
  readonly isoImage?: { readonly name: string; readonly imageDataUrl?: string | null } | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** The first disk of a server, and under it what all of its disks hold together. */
const DisksCell = ({ disks }: { disks: Row['disks'] }) => {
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

/** What each column sorts servers by, by column id. The actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, ServerSortField>>> = {
  isoImage: 'ISO_IMAGE',
  name: 'NAME',
  cpuCount: 'CPU_COUNT',
  ramGb: 'RAM_GB',
  disks: 'DISK_GB',
  createdAt: 'CREATED_AT'
}

/** How each column filters servers, by column id. The disks by what they hold together, in GB. */
const FILTERS: ListFilters<ServerFilter> = {
  isoImage: { ...TEXT_FILTER, field: 'isoImage' },
  name: { ...TEXT_FILTER, field: 'name' },
  cpuCount: { ...NUMBER_FILTER, field: 'cpuCount' },
  ramGb: { ...NUMBER_FILTER, field: 'ramGb' },
  disks: { ...NUMBER_FILTER, field: 'diskGb' },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

/** The one form that is open: a new server's, or that of the server being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly server: Row }

/**
 * The servers of one datacenter: the machines a service can run on. A table, a page at a time, sorted and filtered by the service; a server is added,
 * edited or deleted in place, with one form open at a time. A server that still runs a service, or that another server is reached
 * through, cannot be deleted. A server's name, and its key button, open its page (`/servers/$id`: SSH access). Every change is followed
 * by a new read, which always asks the service (`network-only`).
 */
export const DatacenterServers = ({ idDatacenter }: { idDatacenter: string }) => {
  const client = useClient()
  const { sort, onSort, page, setPage, filters, applied, onFilter } = useSortedPaging<ServerSortField>()
  const toasts = useToasts()

  const [{ data, error }, reexecute] = useQuery({
    query: ServersDocument,
    variables: {
      idDatacenter,
      filter: toFilterInput(FILTERS, applied),
      sort: [...sort],
      limit: PAGE_SIZE,
      offset: offsetOf(page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  /** `problem` says why the last delete was refused. One that worked is said in a toast. */
  const { editor, problem, setProblem, open, close, done } = useOneEditor<Editor>(reexecute)

  const create = async (values: ServerFormValues): Promise<string | null> => {
    const input = { idDatacenter, ...values }
    const result = await client.mutation(CreateServerDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createServer === undefined) return serverCreateFailure(result.error)

    done()
    return null
  }

  const update = async (id: string, input: ServerFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateServerDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateServer === undefined) return serverUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteServerDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteServer !== true) {
      setProblem({ id: row.id, message: serverDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    toasts.show({ message: `Deleted ${row.name}.` })
    reexecute()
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
    column.accessor('disks', { header: 'Disks', cell: (info) => <DisksCell disks={info.getValue()} /> }),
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
        <div
          ref={focusFirstField}
          role="group"
          aria-label="New server"
          className="rounded-box border border-line bg-surface p-4"
        >
          <ServerForm initial={EMPTY_SERVER} submitLabel="Save new server" onSave={create} onCancel={close} />
        </div>
      ) : null}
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

      {problem === null ? null : <FormError message={problem.message} />}
      {error === undefined ? null : (
        <LoadFailure
          message={SERVERS_LOAD_UNAVAILABLE}
          onRetry={() => {
            reexecute()
          }}
        />
      )}

      {servers === undefined && error === undefined ? <Loading label="Loading the servers…" /> : null}

      <PagedTable
        label="Servers"
        columns={columns}
        list={servers}
        sort={sort}
        sortFields={SORT_FIELDS}
        onSort={onSort}
        filters={FILTERS}
        values={filters}
        onFilter={onFilter}
        page={page}
        onPageChange={setPage}
        empty="No servers yet."
      />
    </section>
  )
}

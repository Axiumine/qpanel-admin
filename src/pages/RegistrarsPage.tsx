import type { RegistrarSortField } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DeleteRegistrarDocument } from '@/api/operations/adminResource/deleteRegistrar'
import { RegistrarsDocument } from '@/api/operations/adminResource/registrars'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { columnHelper, DataTable } from '@/components/ui/DataTable'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import type { ListSort } from '@/lists/listState'
import { offsetOf, PAGE_SIZE, toggleSort } from '@/lists/listState'
import { registrarDeleteFailure, REGISTRARS_LOAD_UNAVAILABLE } from '@/registrars/messages'

interface Row {
  readonly id: string
  readonly name: string
  readonly websiteUrl?: string | null
  readonly iconDataUrl?: string | null
  readonly createdAt: string
}

const column = columnHelper<Row>()

/** The columns the service can sort registrars by, by column id. The icon, the website and the actions have no sort. */
const SORT_FIELDS: Readonly<Partial<Record<string, RegistrarSortField>>> = { name: 'NAME', createdAt: 'CREATED_AT' }

const INITIAL_SORT: ListSort<RegistrarSortField> = { field: 'NAME', direction: 'ASC' }

/** What the page says after a delete: a failure in the red box, a success in plain text. */
interface Answer {
  readonly message: string
  readonly failed: boolean
}

/**
 * `/registrars`: the registrars, a page at a time. Search, sort and page are the service's work (the table registers none of the
 * features that would do them here), and any of the three starts again from the first page.
 *
 * The query always asks the service (`network-only`): a list drawn from the cache after a registrar was created, edited or deleted
 * elsewhere would show the old rows. A delete answers `true` and names no type, so the page asks again itself.
 */
export const RegistrarsPage = () => {
  const client = useClient()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState(INITIAL_SORT)
  const [page, setPage] = useState(1)
  const [answer, setAnswer] = useState<Answer | null>(null)

  const [{ data, error }, reexecute] = useQuery({
    query: RegistrarsDocument,
    variables: { search: search === '' ? null : search, sort, limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteRegistrarDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteRegistrar !== true) {
      setAnswer({ message: registrarDeleteFailure(result.error), failed: true })
      return
    }

    setAnswer({ message: `Deleted ${row.name}.`, failed: false })
    reexecute()
  }

  const columns = column.columns([
    column.display({
      id: 'icon',
      header: 'Icon',
      cell: (info) => {
        const { iconDataUrl } = info.row.original

        return iconDataUrl == null ? null : <img src={iconDataUrl} alt="" className="size-8 object-contain" />
      }
    }),
    column.accessor('name', { header: 'Name' }),
    column.accessor('websiteUrl', {
      header: 'Website',
      cell: (info) => {
        const url = info.getValue()

        return url == null ? (
          EMPTY_CELL
        ) : (
          <a href={url} target="_blank" rel="noopener noreferrer" className="text-brand underline">
            {url}
          </a>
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
            <IconButton asChild label={`Edit registrar ${row.name}`} tooltip="Edit registrar">
              <Link to="/registrars/$id/edit" params={{ id: row.id }}>
                <IconPen />
              </Link>
            </IconButton>
            <ConfirmDialog
              trigger={
                <IconButton variant="danger" label={`Delete registrar ${row.name}`} tooltip="Delete registrar">
                  <IconTrash />
                </IconButton>
              }
              title="Delete this registrar?"
              description={`${row.name} will be deleted. This cannot be undone.`}
              confirmLabel="Delete registrar"
              confirmIcon={<IconTrash />}
              cancelLabel="Cancel deletion"
              onConfirm={() => void remove(row)}
            />
          </div>
        )
      }
    })
  ])

  const registrars = data?.registrars

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Registrars</h1>
        <IconButton asChild variant="primary" label="New registrar">
          <Link to="/registrars/new">
            <IconPlus />
          </Link>
        </IconButton>
      </div>

      <SearchBox
        label="Search registrars"
        value={search}
        onSearch={(term) => {
          setSearch(term)
          setPage(1)
        }}
      />

      {answer === null ? null : answer.failed ? (
        <FormError message={answer.message} />
      ) : (
        <p role="status" className="text-sm">
          {answer.message}
        </p>
      )}
      {error === undefined ? null : <FormError message={REGISTRARS_LOAD_UNAVAILABLE} />}

      {registrars === undefined && error === undefined ? <Loading label="Loading the registrars…" /> : null}

      {registrars === undefined ? null : (
        <>
          <DataTable
            label="Registrars"
            columns={columns}
            rows={registrars.items}
            sort={sort}
            sortFields={SORT_FIELDS}
            onSort={(field) => {
              setSort(toggleSort(sort, field))
              setPage(1)
            }}
          />
          {registrars.items.length === 0 ? <p className="text-sm text-ink-muted">No registrars found.</p> : null}
          <Pagination page={page} shown={registrars.items.length} total={registrars.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}

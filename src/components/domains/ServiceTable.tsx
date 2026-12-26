import type { ReactNode } from 'react'
import { Fragment } from 'react'

import { FilterRow } from '@/components/ui/FilterRow'
import { FormError } from '@/components/ui/FormError'
import { NoteText } from '@/components/ui/NoteText'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { WebLink } from '@/components/ui/WebLink'
import { WideRow } from '@/components/ui/WideRow'
import type { InvoiceFrequencyName } from '@/domains/frequency'
import { FREQUENCY_LABEL } from '@/domains/frequency'
import { formatEur } from '@/domains/money'
import { termsText } from '@/domains/price'
import { EMPTY_CELL } from '@/lib/format'
import type { RowFilterKind } from '@/lists/filters'
import type { SortValue } from '@/lists/sortRows'
import { useFilteredRows } from '@/lists/useFilteredRows'
import { useSortedRows } from '@/lists/useSortedRows'
import { serverLabel } from '@/servers/options'

export interface ListedService {
  readonly id: string
  readonly name: string
  readonly server?: { readonly id: string; readonly name: string; readonly datacenterName: string } | null
  readonly host?: string | null
  readonly port?: number | null
  readonly url?: string | null
  readonly version?: string | null
  readonly repositoryUrl?: string | null
  readonly priceCents?: number | null
  readonly invoiceFrequency?: InvoiceFrequencyName | null
  readonly paymentTermsDays?: number | null
  readonly notes?: string | null
}

/**
 * One value of a service: its header, what the column sorts and filters by (`null` where the service has none) and what the cell
 * shows.
 */
interface Column {
  readonly header: string
  readonly value: (service: ListedService) => SortValue
  /** How the column is filtered: by a text it contains, unless said. */
  readonly filter?: RowFilterKind
  /** What the cell shows instead of the value. */
  readonly show?: (service: ListedService) => ReactNode
}

const serverOf = ({ server }: ListedService): string | null => (server ? serverLabel(server) : null)

/** An address in a cell: cut to its room, and whole in its tooltip, so that the columns after it stay in sight. */
const addressCell = (address: string | null | undefined): ReactNode =>
  address ? <WebLink address={address} className="block max-w-40 truncate @3xl:max-w-64" /> : null

const serviceColumns = (): readonly Column[] => [
  { header: 'Name', value: (service) => service.name },
  { header: 'Server', value: serverOf },
  { header: 'Host', value: (service) => service.host ?? null },
  // A port is a number to sort by and a name to read: never written with a thousands separator.
  { header: 'Port', value: (service) => service.port ?? null, filter: 'number' },
  { header: 'URL', value: (service) => service.url ?? null, show: ({ url }) => addressCell(url) },
  { header: 'Version', value: (service) => service.version ?? null },
  {
    header: 'Repository',
    value: (service) => service.repositoryUrl ?? null,
    show: ({ repositoryUrl }) => addressCell(repositoryUrl)
  },
  {
    header: 'Price',
    value: (service) => service.priceCents ?? null,
    filter: 'money',
    show: ({ priceCents }) => (priceCents == null ? null : formatEur(priceCents))
  },
  {
    header: 'Invoiced',
    value: ({ invoiceFrequency }) => (invoiceFrequency == null ? null : FREQUENCY_LABEL[invoiceFrequency]),
    filter: 'choice'
  },
  {
    header: 'Days to pay',
    value: (service) => service.paymentTermsDays ?? null,
    filter: 'number',
    show: ({ paymentTermsDays }) => (paymentTermsDays == null ? null : termsText(paymentTermsDays))
  },
  {
    header: 'Notes',
    value: (service) => service.notes || null,
    show: ({ notes }) => (notes ? <NoteText>{notes}</NoteText> : null)
  }
]

interface ServiceTableProps<Service> {
  /** Names the table for a screen reader. */
  label: string
  services: readonly Service[]
  /** The buttons of a row. */
  actions: (service: Service) => ReactNode
  /** What stands in a row's place, across the table: its edit form. `null` for the row itself. */
  editor: (service: Service) => ReactNode
  /** Why an action on one of the rows was refused, said under it. */
  problem: { readonly id: string; readonly message: string } | null
  /** What is open under a row, across the table: its credentials. `null` for nothing. */
  detail: (service: Service) => ReactNode
}

/**
 * The services of a subdomain, one line each with a column for each value, a rule between the lines, and every column of data sorting
 * and filtering them. A value a service does not have is a dash. A row being edited gives its place to the form, and stays whatever
 * is typed in the filters, as does one whose credentials are open.
 */
export const ServiceTable = <Service extends ListedService>({
  label,
  services,
  actions,
  editor,
  problem,
  detail
}: ServiceTableProps<Service>) => {
  const columns = serviceColumns()
  const { filters, values, onFilter, filtered } = useFilteredRows(
    services,
    Object.fromEntries(columns.map(({ header, value, filter = 'text' }) => [header, { kind: filter, of: value }])),
    (service) => editor(service) !== null || detail(service) !== null
  )
  const { sort, setSort, sorted } = useSortedRows(filtered, (service, header: string) => {
    // A sort names a header of this table.
    return (columns.find((column) => column.header === header) as Column).value(service)
  })

  return (
    // `relative`: the hidden header text stays in the table's own scrolling area.
    <div className="@container relative overflow-x-auto rounded-box border border-line bg-surface">
      <table aria-label={label} className="stacked w-full text-left text-xs @3xl:text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map(({ header }) => (
              <SortableHeader
                key={header}
                field={header}
                sort={sort}
                onSort={setSort}
                className="px-2 py-2 font-semibold whitespace-nowrap @3xl:px-3"
              >
                {header}
              </SortableHeader>
            ))}
            {/* As wide as the buttons, at the right edge of what is seen: they stay there while a wide table is scrolled sideways. */}
            <th scope="col" className="sticky right-0 w-px border-l border-line bg-surface px-2 py-2">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
          <FilterRow
            columns={[
              ...columns.map(({ header }) => ({ key: header, label: header, filter: filters[header] })),
              {
                key: 'actions',
                label: 'Actions',
                filter: undefined,
                className: 'sticky right-0 w-px border-b border-l border-line bg-surface'
              }
            ]}
            values={values}
            onFilter={onFilter}
          />
        </thead>
        <tbody>
          {sorted.map((service) => {
            const form = editor(service)
            const below = detail(service)

            return (
              <Fragment key={service.id}>
                {form === null ? (
                  <tr className="border-b border-line last:border-b-0">
                    {columns.map(({ header, value, show = value }, position) => {
                      const content = show(service) ?? EMPTY_CELL

                      return position === 0 ? (
                        <th
                          key={header}
                          scope="row"
                          data-label={header}
                          className="px-2 py-2 align-middle font-semibold @3xl:px-3"
                        >
                          {content}
                        </th>
                      ) : (
                        <td key={header} data-label={header} className="px-2 py-2 align-middle @3xl:px-3">
                          {content}
                        </td>
                      )
                    })}
                    <td className="sticky right-0 w-px border-l border-line bg-surface px-2 py-2 align-middle">
                      <div className="flex gap-1">{actions(service)}</div>
                    </td>
                  </tr>
                ) : (
                  <WideRow span={columns.length + 1}>{form}</WideRow>
                )}
                {below === null ? null : <WideRow span={columns.length + 1}>{below}</WideRow>}
                {problem?.id === service.id ? (
                  <WideRow span={columns.length + 1}>
                    <FormError message={problem.message} />
                  </WideRow>
                ) : null}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

import type { ReactNode } from 'react'
import { Fragment } from 'react'

import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import { useConnectionDisclosure } from '@/components/connection/ConnectionDisclosure'
import { RoleLine } from '@/components/instances/RoleLine'
import { StoredPassword } from '@/components/instances/StoredPassword'
import { FilterRow } from '@/components/ui/FilterRow'
import { FormError } from '@/components/ui/FormError'
import { OneLine } from '@/components/ui/OneLine'
import { SortableHeader } from '@/components/ui/SortableHeader'
import { WideRow } from '@/components/ui/WideRow'
import { EMPTY_CELL } from '@/lib/format'
import type { RowFilterKind } from '@/lists/filters'
import type { SortValue } from '@/lists/sortRows'
import { useFilteredRows } from '@/lists/useFilteredRows'
import { useSortedRows } from '@/lists/useSortedRows'

/** A management account or an application database user, as a list of them shows it: never a password. */
export interface ListedCredential {
  readonly id: string
  readonly username: string
  readonly roles: readonly string[]
  readonly unknownRoles: readonly string[]
  readonly secretId: string | null
  /** A list that does not ask for notes has none. */
  readonly notes?: string | null
}

/** A management account or an application database user with everything its form edits. */
export interface Credential extends ListedCredential {
  /** MongoDB's authSource: a management account's only. */
  readonly authDatabase?: string | null
  readonly hostPattern: string | null
  readonly hasPassword: boolean
  readonly notes: string | null
}

/** A column of one table, between the password and the notes. */
export interface CredentialColumn<Row> {
  readonly header: string
  /** The classes that size its cells, where an ordinary share of the width (`SHARE_CLASS`) is not what it takes. */
  readonly sizing?: string
  /** What the column is sorted by, `null` where the row has no value. */
  readonly value: (row: Row) => SortValue
  /** How the column is filtered: by a text it contains, unless said. */
  readonly filter?: RowFilterKind
  /** What the filter reads where that is not `value`. */
  readonly filterValue?: (row: Row) => SortValue
  /** What the cell shows. */
  readonly cell: (row: Row) => ReactNode
}

interface CredentialTableProps<Row extends ListedCredential> {
  /** Names the table for a screen reader. */
  label: string
  /** Whose connection each row's button shows. */
  kind: CredentialKind
  rows: readonly Row[]
  /** Names a row's credential on its password and its connection: the username, with the database where the table lists several. */
  nameOf: (row: Row) => string
  /** The columns this table has of its own. */
  columns: readonly CredentialColumn<Row>[]
  /** The buttons of a row after the connection's. */
  actions: (row: Row) => ReactNode
  /** What stands in a row's place, across the table: its edit form. `null` for the row itself. */
  editor?: (row: Row) => ReactNode
  /** Why an action on one of the rows was refused, said under it. */
  problem: { readonly id: string; readonly message: string } | null
  /** Each row starts with its connection panel open, where the connections are what the page is read for. */
  connectionsOpen?: boolean
}

// A line is one line: no cell wraps, and each cell cuts a text longer than its room. A narrow table draws smaller and closer.
const CELL_CLASS = 'px-2 py-2 align-middle whitespace-nowrap @3xl:px-3'
const HEADER_CLASS = 'border-b border-line px-2 py-2 font-semibold @3xl:px-3'
// A column of text takes a share of the width that the password and the buttons leave, whatever its longest text: that is what keeps
// every column in sight. `max-w-0` is what lets a cell be narrower than its text.
const SHARE_CLASS = 'w-[18%] max-w-0'
// As wide as the buttons, at the right edge of what is seen: they stay there should a table ever be wider than its room.
const ACTIONS_CLASS = 'sticky right-0 w-px border-l border-line bg-surface'

interface CredentialRowProps<Row> {
  kind: CredentialKind
  row: Row
  name: string
  columns: readonly CredentialColumn<Row>[]
  actions: ReactNode
  connectionsOpen: boolean
}

/** One credential on one line: its cells, its buttons, and under it its connection panel while the admin has it open. */
const CredentialRow = <Row extends ListedCredential>({
  kind,
  row,
  name,
  columns,
  actions,
  connectionsOpen
}: CredentialRowProps<Row>) => {
  const { button, panel } = useConnectionDisclosure({ kind, id: row.id, label: name, initiallyOpen: connectionsOpen })

  return (
    <>
      <tr className="border-b border-line last:border-b-0">
        {columns.map(({ header, cell, sizing = SHARE_CLASS }, position) =>
          position === 0 ? (
            <th key={header} scope="row" data-label={header} className={`${CELL_CLASS} ${sizing} font-semibold`}>
              {cell(row)}
            </th>
          ) : (
            <td key={header} data-label={header} className={`${CELL_CLASS} ${sizing}`}>
              {cell(row)}
            </td>
          )
        )}
        <td className={`${CELL_CLASS} ${ACTIONS_CLASS}`}>
          <div className="flex gap-1">
            {button}
            {actions}
          </div>
        </td>
      </tr>
      {panel === null ? null : <WideRow span={columns.length + 1}>{panel}</WideRow>}
    </>
  )
}

/**
 * Management accounts or application database users, one line each: the username, the roles (marked when the catalogue does not know
 * one), the password as masked text with its eye and copy buttons (`StoredPassword`), what the table adds of its own, the notes where any
 * row has some, and the row's actions, the connection panel first. The columns share the width of the table, so that all of them are in
 * sight: a text longer than its room is cut, and whole in its tooltip. The password and the buttons are as wide as what they hold, and a
 * revealed password wraps inside its cell where it is longer than the room it may take. Every column of data sorts and filters the
 * rows here, as every table does. It is given no password: the password's buttons and the connection panel are the only ways to one.
 *
 * A row being edited gives its place to the form, which takes the password's line and the panel with it, and whatever they had revealed.
 */
export const CredentialTable = <Row extends ListedCredential>({
  label,
  kind,
  rows,
  nameOf,
  columns,
  actions,
  editor,
  problem,
  connectionsOpen = false
}: CredentialTableProps<Row>) => {
  const all: readonly CredentialColumn<Row>[] = [
    {
      header: 'User',
      // What tells the lines apart: a larger share than the columns after the password.
      sizing: 'w-[26%] max-w-0',
      value: (row) => row.username,
      cell: (row) => <OneLine>{row.username}</OneLine>
    },
    {
      header: 'Roles',
      // What the user may do, which the admin reads here: the largest share.
      sizing: 'w-[31%] max-w-0 min-w-16',
      value: (row) => row.roles.join(', ') || null,
      cell: (row) =>
        row.roles.length === 0 ? (
          EMPTY_CELL
        ) : (
          <RoleLine label={`Roles of ${row.username}`} roles={row.roles} unknown={row.unknownRoles} />
        )
    },
    {
      header: 'Password',
      // No share and no cut: the cell is as wide as the line of the password.
      sizing: '',
      // Those with none first, then those with a password stored.
      value: (row) => Number(row.secretId !== null),
      // Whether one is stored, which is all that is ever asked of a password here.
      filter: 'choice',
      filterValue: (row) => (row.secretId !== null ? 'Set' : 'Not set'),
      cell: (row) => <StoredPassword secretId={row.secretId} owner={nameOf(row)} />
    },
    ...columns,
    ...(rows.some((row) => row.notes)
      ? [
          {
            header: 'Notes',
            value: (row: Row) => row.notes || null,
            cell: (row: Row) => (row.notes ? <OneLine className="italic">{row.notes}</OneLine> : EMPTY_CELL)
          }
        ]
      : [])
  ]
  const { filters, values, onFilter, filtered } = useFilteredRows(
    rows,
    Object.fromEntries(
      all.map(({ header, value, filter = 'text', filterValue = value }) => [header, { kind: filter, of: filterValue }])
    ),
    (row) => (editor?.(row) ?? null) !== null
  )
  // The column a sort names may have gone since: the last note was removed.
  const { sort, setSort, sorted } = useSortedRows(
    filtered,
    (row, header: string) => all.find((column) => column.header === header)?.value(row) ?? null
  )

  return (
    // `relative`: the hidden header text stays in the table's own scrolling area.
    <div className="@container relative overflow-x-auto rounded-box border border-line bg-surface">
      <table aria-label={label} className="stacked w-full text-left text-xs @3xl:text-sm">
        <thead>
          <tr>
            {all.map(({ header }) => (
              <SortableHeader key={header} field={header} sort={sort} onSort={setSort} className={HEADER_CLASS}>
                {header}
              </SortableHeader>
            ))}
            <th scope="col" className={`${HEADER_CLASS} ${ACTIONS_CLASS}`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
          <FilterRow
            columns={[
              ...all.map(({ header }) => ({ key: header, label: header, filter: filters[header] })),
              { key: 'actions', label: 'Actions', filter: undefined, className: `border-b ${ACTIONS_CLASS}` }
            ]}
            values={values}
            onFilter={onFilter}
          />
        </thead>
        <tbody>
          {sorted.map((row) => {
            const form = editor?.(row) ?? null

            return (
              <Fragment key={row.id}>
                {form === null ? (
                  <CredentialRow
                    kind={kind}
                    row={row}
                    name={nameOf(row)}
                    columns={all}
                    actions={actions(row)}
                    connectionsOpen={connectionsOpen}
                  />
                ) : (
                  <WideRow span={all.length + 1}>{form}</WideRow>
                )}
                {problem?.id === row.id ? (
                  <WideRow span={all.length + 1}>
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

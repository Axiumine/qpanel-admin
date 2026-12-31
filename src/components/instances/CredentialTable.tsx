import type { ReactNode } from 'react'

import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import { useConnectionDisclosure } from '@/components/connection/ConnectionDisclosure'
import { RoleLine } from '@/components/instances/RoleLine'
import type { LineColumn } from '@/components/ui/LineTable'
import { Line, LineTable, notesColumns, passwordColumn } from '@/components/ui/LineTable'
import { OneLine } from '@/components/ui/OneLine'
import type { EngineWords } from '@/instances/words'
import { EMPTY_CELL } from '@/lib/format'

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
  /** MongoDB's authSource. */
  readonly authDatabase?: string | null
  readonly hostPattern: string | null
  readonly hasPassword: boolean
  readonly notes: string | null
}

/** A column of one table, between the password and the notes. */
export type CredentialColumn<Row> = LineColumn<Row>

interface CredentialTableProps<Row extends ListedCredential> {
  /** Names the table for a screen reader. */
  label: string
  /** Whose connection each row's button shows. */
  kind: CredentialKind
  /** What the columns are called: the engine's words, or the plain ones for a table of several engines. */
  words: EngineWords
  /** What each row's secret is called, where the rows are of several engines; `words` otherwise. */
  wordsOfRow?: (row: Row) => EngineWords
  rows: readonly Row[]
  /** Names a row's credential on its password and its connection: the username, with the database where the table lists several. */
  nameOf: (row: Row) => string
  /** The columns this table has of its own. */
  columns: readonly CredentialColumn<Row>[]
  /** The buttons of a row after the connection's. */
  actions: (row: Row) => ReactNode
  /** What stands in a row's place, across the table: its edit form. `null` for the row itself. */
  editor?: (row: Row) => ReactNode
  /** Each row starts with its connection panel open, where the connections are what the page is read for. */
  connectionsOpen?: boolean
}

interface CredentialRowProps<Row> {
  kind: CredentialKind
  row: Row
  name: string
  columns: readonly CredentialColumn<Row>[]
  actions: ReactNode
  connectionsOpen: boolean
}

/** One credential on one line: its connection button before its own, and under it its connection panel while the admin has it open. */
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
    <Line
      row={row}
      columns={columns}
      actions={
        <>
          {button}
          {actions}
        </>
      }
      panel={panel}
    />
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
  words,
  wordsOfRow,
  rows,
  nameOf,
  columns,
  actions,
  editor,
  connectionsOpen = false
}: CredentialTableProps<Row>) => {
  const all: readonly CredentialColumn<Row>[] = [
    {
      header: words.userColumn,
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
    passwordColumn((row) => row.secretId, nameOf, words, wordsOfRow),
    ...columns,
    ...notesColumns(rows)
  ]

  return (
    <LineTable
      label={label}
      rows={rows}
      columns={all}
      editor={editor}
      line={(row) => (
        <CredentialRow
          kind={kind}
          row={row}
          name={nameOf(row)}
          columns={all}
          actions={actions(row)}
          connectionsOpen={connectionsOpen}
        />
      )}
    />
  )
}

import type { ClientFieldName } from '@/clients/fields'
import { CLIENT_FIELD_GROUPS } from '@/clients/fields'
import { toCsv } from '@/export/csv'

/** A client as the export reads it: every field a page shows, when it was archived and when it was made. */
export type ExportedClient = { readonly [name in ClientFieldName]?: string | null } & {
  readonly archivedAt?: string | null
  readonly createdAt: string
}

/** The day of a timestamp, or nothing. */
const day = (timestamp: string | null | undefined): string => timestamp?.slice(0, 10) ?? ''

export const clientsCsv = (clients: readonly ExportedClient[]): string => {
  const fields = CLIENT_FIELD_GROUPS.flatMap((group) => group.fields)

  return toCsv(
    [...fields.map((field) => field.label), 'Archived on', 'Created on'],
    clients.map((client) => [...fields.map((field) => client[field.name] ?? ''), day(client.archivedAt), day(client.createdAt)])
  )
}

import type { ServerFormInput } from '@/servers/schemas'

/** The form of a server that does not exist yet. */
export const EMPTY_SERVER: ServerFormInput = { name: '', notes: '' }

/** What a saved server puts in the form: a blank where it has no notes. */
export const serverToFormInput = (server: { readonly name: string; readonly notes?: string | null }): ServerFormInput => ({
  name: server.name,
  notes: server.notes ?? ''
})

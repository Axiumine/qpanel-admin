import type { ClientFieldName } from '@/clients/fields'
import { CLIENT_FIELD_NAMES } from '@/clients/fields'
import type { ClientFormInput } from '@/clients/schemas'

/** The form of a client that does not exist yet: every field empty. */
export const EMPTY_CLIENT: ClientFormInput = Object.fromEntries(CLIENT_FIELD_NAMES.map((name) => [name, ''])) as ClientFormInput

/** What a saved client puts in the form: each field as it is saved, an empty string where it has no value. */
export const clientToFormInput = (client: { readonly [Name in ClientFieldName]?: string | null }): ClientFormInput =>
  Object.fromEntries(CLIENT_FIELD_NAMES.map((name) => [name, client[name] ?? ''])) as ClientFormInput

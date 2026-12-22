import type { ServiceCredentialKind } from '@gql/adminResource/graphql'
import { z } from 'zod'

import { PASSWORD_MAX_BYTES } from '@/accounts/schemas'
import { NOTE_BODY_MAX } from '@/clients/schemas'
import { blankToNull, isBlankOr, optionalText } from '@/lib/optional'

/**
 * The form of a credential of a service, rule for rule what the resource service reads (its `src/modules/serviceCredential/`).
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export const CREDENTIAL_LABEL_MAX = 100
export const CREDENTIAL_URL_MAX = 2048
export const CREDENTIAL_USERNAME_MAX = 128

export const CREDENTIAL_KINDS = [
  'CONTROL_PANEL',
  'SFTP',
  'FTP',
  'API_KEY',
  'OTHER'
] as const satisfies readonly ServiceCredentialKind[]

export const CREDENTIAL_KIND_LABEL: Readonly<Record<ServiceCredentialKind, string>> = {
  CONTROL_PANEL: 'Control panel',
  SFTP: 'SFTP',
  FTP: 'FTP',
  API_KEY: 'API key',
  OTHER: 'Other'
}

export const URL_MESSAGE = 'Enter an http, https, ftp, ftps or sftp address with no user name or password in it.'
export const SECRET_MISSING = 'Enter the secret.'
export const CREDENTIAL_SECRET_TOO_LONG = 'This is at most 64 KB.'
export const CREDENTIAL_SECRET_MULTILINE = 'This field takes one line: the text you pasted has several.'

const SCHEME = /^(?:https?|ftps?|sftp):\/\/\S+$/iu

/** An address the service takes: one of its schemes, and no user information, which has fields of its own. */
export const isCredentialUrl = (text: string): boolean => {
  if (!SCHEME.test(text) || !URL.canParse(text)) return false

  const { username, password } = new URL(text)

  return username === '' && password === ''
}

/** The form of a credential: a new one needs its secret, a saved one keeps the stored secret when the field is left empty. */
export const credentialSchema = (creating: boolean) =>
  z.object({
    kind: z.enum(CREDENTIAL_KINDS),
    label: z
      .string()
      .trim()
      .min(1, 'Enter a label.')
      .max(CREDENTIAL_LABEL_MAX, `The label is at most ${String(CREDENTIAL_LABEL_MAX)} characters.`),
    url: z
      .string()
      .trim()
      .max(CREDENTIAL_URL_MAX, `Use at most ${String(CREDENTIAL_URL_MAX)} characters.`)
      .refine(isBlankOr(isCredentialUrl), URL_MESSAGE)
      .transform(blankToNull),
    username: optionalText(CREDENTIAL_USERNAME_MAX),
    // ⚠️ Kept exactly as typed: nothing is trimmed from a secret.
    secret: z
      .string()
      .refine((text) => !creating || text !== '', SECRET_MISSING)
      .refine((text) => new TextEncoder().encode(text).length <= PASSWORD_MAX_BYTES, CREDENTIAL_SECRET_TOO_LONG),
    notes: optionalText(NOTE_BODY_MAX)
  })

export type CredentialFormInput = z.input<ReturnType<typeof credentialSchema>>
export type CredentialFormValues = z.output<ReturnType<typeof credentialSchema>>

/** The form of a credential that does not exist yet. */
export const EMPTY_CREDENTIAL: CredentialFormInput = {
  kind: 'CONTROL_PANEL',
  label: '',
  url: '',
  username: '',
  secret: '',
  notes: ''
}

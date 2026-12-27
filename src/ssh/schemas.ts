import {
  isSshUsername,
  KNOCK_MAX_DELAY_MS,
  KNOCK_MAX_OPEN_SECONDS,
  KNOCK_MAX_PORTS
} from '@axiumine/qpanel-common/catalogues/ssh'
import type { KnockProtocol, SshKeyKind } from '@gql/adminResource/graphql'
import { z } from 'zod'

import { PASSWORD_MAX_BYTES } from '@/accounts/schemas'
import { NOTE_BODY_MAX } from '@/clients/schemas'
import { normalizeHost } from '@/domains/dns'
import { PORT_MAX, wholeNumberBetween } from '@/domains/schemas'
import { blankToNull, isBlankOr, optionalText } from '@/lib/optional'

/**
 * The forms of SSH access, rule for rule what the resource service reads (its `src/modules/ssh/input.mts`). The rules of a user name,
 * of the ways to log in and of a knock are qpanel-common's (`catalogues/ssh`).
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export const SSH_KEY_LABEL_MAX = 100
export const SSH_KEY_LOCATION_MAX = 512
export const SSH_PUBLIC_KEY_MAX = 16_384
export const SSH_DEFAULT_PORT = 22
/** The longest shell of an SSH user. */
export const SSH_SHELL_MAX = 255
/** The longest host key the service keeps: its type and base64, without the comment. */
export const SSH_HOST_KEY_MAX = 2048
/** How many other addresses a server has at most, and the longest label of one. */
export const SSH_ADDRESSES_MAX = 8
/** How many shared identities the service links to one user. */
export const SSH_IDENTITIES_PER_USER_MAX = 16
export const SSH_ADDRESS_LABEL_MAX = 100

export const PROTOCOLS = ['TCP', 'UDP'] as const satisfies readonly KnockProtocol[]

export const KEY_KINDS = ['KEY', 'SECURITY_KEY', 'CERTIFICATE'] as const satisfies readonly SshKeyKind[]

export const KEY_KIND_LABEL: Readonly<Record<SshKeyKind, string>> = {
  KEY: 'Key file',
  SECURITY_KEY: 'Security key (passkey)',
  CERTIFICATE: 'Certificate'
}

// A key line of OpenSSH, as the service takes it: the type, the base64 and, optionally, a comment. The base64 of a public key or
// of a certificate opens with the length of its type's name, so with `AAAA`; a private key does not, on its own lines or
// flattened into one. No control character (`\p{Cc}`) anywhere.
const KEY_LINE = /^[a-z][a-z0-9-]*(?:@[a-z0-9.-]+)? AAAA[A-Za-z0-9+/]*={0,2}(?: \P{Cc}*)?$/u
const CERTIFICATE_LINE = /^[a-z0-9-]+-cert-v01@openssh\.com /u
// No control character, no `"`, and not read as an option.
const KEY_LOCATION = /^[^-\p{Cc}"][^\p{Cc}"]*$/u

// A path or a name on one line: no control character.
const SHELL = /^\P{Cc}*$/u

const PORT_MESSAGE = `Enter a port from 1 to ${String(PORT_MAX)}.`
export const HOST_MESSAGE = 'Enter a host name or an IP address, with no user, port or scheme.'
export const DELAY_MESSAGE = `Enter milliseconds from 0 to ${String(KNOCK_MAX_DELAY_MS)}, or leave it empty.`
export const OPEN_MESSAGE = `Enter seconds from 1 to ${String(KNOCK_MAX_OPEN_SECONDS)}, or leave it empty.`
export const USERNAME_MESSAGE = 'Use letters, digits and . - _ @ \\ $, starting with a letter, a digit or _ (at most 128).'
export const PUBLIC_KEY_MESSAGE = 'Paste one public key line, as in a .pub file.'
export const CERTIFICATE_MESSAGE = 'Paste one certificate line, as in a -cert.pub file.'
export const LOCATION_MESSAGE = 'One line with no quote, not starting with -.'
export const HOST_KEY_MESSAGE = 'Paste one public key line: its type and its base64, as in ssh_host_ed25519_key.pub.'
export const HOST_KEY_TOO_LONG = `The key, without its comment, is at most ${String(SSH_HOST_KEY_MAX)} characters.`
export const SECRET_TOO_LONG = 'This is at most 64 KB.'
export const SHELL_MESSAGE = 'One line with no control character.'

/** A port typed as text, as a number. `blank` is what an empty field means, when it means anything. */
const portText = (blank?: number) =>
  z
    .string()
    .trim()
    .transform((text, context) => {
      const port = text === '' && blank !== undefined ? blank : wholeNumberBetween(text, 1, PORT_MAX)

      if (port === null) {
        context.addIssue(PORT_MESSAGE)
        return z.NEVER
      }

      return port
    })

/** An optional whole number from `lowest` to `highest`, typed; a blank one is `null`. */
const optionalNumber = (lowest: number, highest: number, message: string) =>
  z
    .string()
    .trim()
    .transform((text, context) => {
      if (text === '') return null

      const value = wholeNumberBetween(text, lowest, highest)

      if (value === null) {
        context.addIssue(message)
        return z.NEVER
      }

      return value
    })

const knockPortSchema = z.object({ port: portText(), protocol: z.enum(PROTOCOLS) })

/** A host name or an IP address as typed, as the service stores it. */
const hostText = z
  .string()
  .trim()
  .transform((text, context) => {
    const host = normalizeHost(text)

    if (host === null) {
      context.addIssue(HOST_MESSAGE)
      return z.NEVER
    }

    return host
  })

export const endpointSchema = z
  .object({
    host: hostText,
    port: portText(SSH_DEFAULT_PORT),
    knockSequence: z.array(knockPortSchema).max(KNOCK_MAX_PORTS),
    knockCloseSequence: z.array(knockPortSchema).max(KNOCK_MAX_PORTS),
    knockDelayMs: optionalNumber(0, KNOCK_MAX_DELAY_MS, DELAY_MESSAGE),
    knockOpenSeconds: optionalNumber(1, KNOCK_MAX_OPEN_SECONDS, OPEN_MESSAGE),
    idJumpUser: z.string().transform(blankToNull)
  })
  // A closing sequence, a pause and an open time belong to a server that knocks: with no knock they are none.
  .transform((values) =>
    values.knockSequence.length === 0
      ? { ...values, knockCloseSequence: [], knockDelayMs: null, knockOpenSeconds: null }
      : values
  )

export type EndpointFormInput = z.input<typeof endpointSchema>
export type EndpointFormValues = z.output<typeof endpointSchema>

/** The other addresses of a server, the whole list in order. */
export const addressesSchema = z.object({
  addresses: z
    .array(
      z.object({
        label: z
          .string()
          .trim()
          .min(1, 'Enter a label.')
          .max(SSH_ADDRESS_LABEL_MAX, `The label is at most ${String(SSH_ADDRESS_LABEL_MAX)} characters.`),
        host: hostText,
        port: portText(SSH_DEFAULT_PORT)
      })
    )
    .max(SSH_ADDRESSES_MAX)
})

/** The row of an address that is being added: every field empty. */
export const EMPTY_ADDRESS = { label: '', host: '', port: '' }

export type AddressesFormInput = z.input<typeof addressesSchema>
export type AddressesFormValues = z.output<typeof addressesSchema>

/** A host key line: the service keeps its type and base64, and drops a comment. */
export const hostKeySchema = z.object({
  publicKey: z
    .string()
    .trim()
    .max(SSH_PUBLIC_KEY_MAX, `Use at most ${String(SSH_PUBLIC_KEY_MAX)} characters.`)
    .refine((text) => KEY_LINE.test(text), HOST_KEY_MESSAGE)
    .refine((text) => text.split(' ', 2).join(' ').length <= SSH_HOST_KEY_MAX, HOST_KEY_TOO_LONG)
})

export type HostKeyFormInput = z.input<typeof hostKeySchema>
export type HostKeyFormValues = z.output<typeof hostKeySchema>

const fitsASecret = (text: string) => new TextEncoder().encode(text).length <= PASSWORD_MAX_BYTES

/** A secret as typed: kept exactly, and empty means "no change". */
const secretText = z.string().refine(fitsASecret, SECRET_TOO_LONG)

/** What is typed for one way to log in. */
export const sshWaySchema = z.object({
  password: secretText,
  otp: secretText,
  notes: optionalText(NOTE_BODY_MAX)
})

/** An optional line of at most `max` characters that `pattern` takes; a blank one is `null`. */
const optionalLine = (max: number, pattern: RegExp, message: string) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${String(max)} characters.`)
    .refine(
      isBlankOr((text) => pattern.test(text)),
      message
    )
    .transform(blankToNull)

/**
 * The user form: the name and what is kept of the account itself. The ways to log in are not fields of it: the form keeps them as a list
 * of its own, checked by `sshWaySchema`.
 */
export const sshUserSchema = z.object({
  username: z.string().trim().refine(isSshUsername, USERNAME_MESSAGE),
  password: secretText,
  shell: optionalLine(SSH_SHELL_MAX, SHELL, SHELL_MESSAGE),
  notes: optionalText(NOTE_BODY_MAX)
})

export type SshUserFormInput = z.input<typeof sshUserSchema>
export type SshUserFormValues = z.output<typeof sshUserSchema>

export const sshKeySchema = z.object({
  kind: z.enum(KEY_KINDS),
  label: z
    .string()
    .trim()
    .min(1, 'Enter a label.')
    .max(SSH_KEY_LABEL_MAX, `The label is at most ${String(SSH_KEY_LABEL_MAX)} characters.`),
  publicKey: optionalLine(SSH_PUBLIC_KEY_MAX, KEY_LINE, PUBLIC_KEY_MESSAGE),
  certificate: optionalLine(SSH_PUBLIC_KEY_MAX, KEY_LINE, CERTIFICATE_MESSAGE).refine(
    (text) => text === null || CERTIFICATE_LINE.test(text),
    CERTIFICATE_MESSAGE
  ),
  location: optionalLine(SSH_KEY_LOCATION_MAX, KEY_LOCATION, LOCATION_MESSAGE),
  privateKey: secretText.refine((text) => text === '' || text.trim() !== '', 'The private key is blank.'),
  passphrase: secretText,
  pin: secretText
})

export type SshKeyFormInput = z.input<typeof sshKeySchema>
export type SshKeyFormValues = z.output<typeof sshKeySchema>

/**
 * What a secret field says to the service: "remove" pressed is `null`, whatever the hidden field holds; otherwise a typed value is the
 * new one; none typed leaves the key out, which leaves the stored one alone.
 */
export const secretVariables = <Name extends string>(
  name: Name,
  value: string,
  removing: boolean
): Partial<Record<Name, string | null>> => {
  if (removing) return { [name]: null } as Partial<Record<Name, null>>

  return value === '' ? {} : ({ [name]: value } as Partial<Record<Name, string>>)
}

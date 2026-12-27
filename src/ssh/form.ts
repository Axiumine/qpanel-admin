import type { WayDraft } from '@/ssh/logins'
import { newWay } from '@/ssh/logins'
import type { SshEndpoint, SshKey, SshUser } from '@/ssh/outputs'
import { type EndpointFormInput, SSH_DEFAULT_PORT, type SshKeyFormInput, type SshUserFormInput } from '@/ssh/schemas'

const text = (value: number | null | undefined): string => (value === null || value === undefined ? '' : String(value))

const knockRows = (ports: SshEndpoint['knockSequence']) => ports.map(({ port, protocol }) => ({ port: String(port), protocol }))

/** The form of an endpoint: a new one's, or what is saved. */
export const endpointToFormInput = (endpoint: SshEndpoint | null): EndpointFormInput => ({
  host: endpoint?.host ?? '',
  port: String(endpoint?.port ?? SSH_DEFAULT_PORT),
  knockSequence: knockRows(endpoint?.knockSequence ?? []),
  knockCloseSequence: knockRows(endpoint?.knockCloseSequence ?? []),
  knockDelayMs: text(endpoint?.knockDelayMs),
  knockOpenSeconds: text(endpoint?.knockOpenSeconds),
  idJumpUser: endpoint?.idJumpUser ?? ''
})

/** The form of a user who does not exist yet. */
export const EMPTY_SSH_USER: SshUserFormInput = { username: '', password: '', shell: '', notes: '' }

/** What a saved user puts in the form's fields. ⚠️ Never the password: no operation answers one. */
export const sshUserToFormInput = (user: SshUser): SshUserFormInput => ({
  ...EMPTY_SSH_USER,
  username: user.username,
  shell: user.shell ?? '',
  notes: user.notes ?? ''
})

/** The ways of a saved user as the form edits them. ⚠️ Never a secret: no operation answers one. */
export const sshUserToWays = (user: SshUser): readonly WayDraft[] =>
  user.logins.map((way, index) => ({
    ...newWay(index + 1, way.methods),
    id: way.id,
    notes: way.notes ?? '',
    hasPassword: Boolean(way.passwordSecretId),
    hasOtp: Boolean(way.otpSecretId)
  }))

/** The form of a key that does not exist yet. */
export const EMPTY_SSH_KEY: SshKeyFormInput = {
  kind: 'KEY',
  label: '',
  publicKey: '',
  certificate: '',
  location: '',
  privateKey: '',
  passphrase: '',
  pin: ''
}

/** What a saved key, or a shared identity, puts in the form. ⚠️ Never a private key, a passphrase or a PIN. */
export const sshKeyToFormInput = (
  key: Pick<SshKey, 'kind' | 'label' | 'publicKey' | 'certificate' | 'location'>
): SshKeyFormInput => ({
  ...EMPTY_SSH_KEY,
  kind: key.kind,
  label: key.label,
  publicKey: key.publicKey ?? '',
  certificate: key.certificate ?? '',
  location: key.location ?? ''
})

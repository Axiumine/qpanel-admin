import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import type { Credential, CredentialColumn } from '@/components/instances/CredentialTable'
import type { EngineName } from '@/instances/engines'
import { EMPTY_CELL } from '@/lib/format'

/** A column of a text a credential may or may not have. */
const textColumn = (header: string, textOf: (credential: Credential) => string | null): CredentialColumn<Credential> => ({
  header,
  value: (credential) => textOf(credential) || null,
  cell: (credential) => textOf(credential) || EMPTY_CELL
})

/**
 * What the table of an instance's credentials has beyond what every table of them does: MongoDB's authentication database, which only a
 * management account has, and MySQL's host part. The other engines have neither.
 */
export const credentialColumns = (engine: EngineName, kind: CredentialKind): CredentialColumn<Credential>[] => {
  if (engine === 'MONGODB' && kind === 'account') {
    return [textColumn('Authentication database', (credential) => credential.authDatabase ?? null)]
  }

  return engine === 'MYSQL' ? [textColumn('Host part', (credential) => credential.hostPattern)] : []
}

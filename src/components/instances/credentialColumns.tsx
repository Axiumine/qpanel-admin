import type { CredentialKind } from '@/components/connection/ConnectionDisclosure'
import type { Credential, CredentialColumn } from '@/components/instances/CredentialTable'
import { OneLine } from '@/components/ui/OneLine'
import type { EngineName } from '@/instances/engines'
import { EMPTY_CELL } from '@/lib/format'

/** A column of a text a credential may or may not have. */
const textColumn = (header: string, textOf: (credential: Credential) => string | null): CredentialColumn<Credential> => ({
  header,
  value: (credential) => textOf(credential) || null,
  cell: (credential) => {
    const text = textOf(credential)

    return text ? <OneLine className="max-w-28 @5xl:max-w-36 @7xl:max-w-64">{text}</OneLine> : EMPTY_CELL
  }
})

/**
 * What the table of an instance's credentials has beyond what every table of them does: MongoDB's authentication database, which only a
 * management account has, and MySQL's host part. The other engines have neither.
 */
export const credentialColumns = (engine: EngineName, kind: CredentialKind): CredentialColumn<Credential>[] => {
  const authDatabase = textColumn('Authentication database', (credential) => credential.authDatabase ?? null)
  const hostPart = textColumn('Host part', (credential) => credential.hostPattern)
  const own: Record<CredentialKind, Partial<Record<EngineName, CredentialColumn<Credential>[]>>> = {
    account: { MONGODB: [authDatabase], MYSQL: [hostPart] },
    user: { MYSQL: [hostPart] }
  }

  return own[kind][engine] ?? []
}

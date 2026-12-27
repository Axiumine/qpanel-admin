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

    return text ? <OneLine>{text}</OneLine> : EMPTY_CELL
  }
})

/**
 * What the table of an instance's credentials has beyond what every table of them does: MongoDB's authentication database and MySQL's
 * host part, for management accounts and application database users alike. The other engines have neither.
 */
export const credentialColumns = (engine: EngineName): CredentialColumn<Credential>[] => {
  const own: Partial<Record<EngineName, CredentialColumn<Credential>[]>> = {
    MONGODB: [textColumn('Authentication database', (credential) => credential.authDatabase ?? null)],
    MYSQL: [textColumn('Host part', (credential) => credential.hostPattern)]
  }

  return own[engine] ?? []
}

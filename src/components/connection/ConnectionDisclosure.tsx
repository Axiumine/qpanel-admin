import type { CombinedError } from '@urql/core'
import { useState } from 'react'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { AppDatabaseUserConnectionDocument } from '@/api/operations/adminResource/appDatabaseUserConnection'
import { DbAccountConnectionDocument } from '@/api/operations/adminResource/dbAccountConnection'
import { ConnectionPanel } from '@/components/connection/ConnectionPanel'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/FormError'
import { Loading } from '@/components/ui/Loading'
import type { ConnectionSource } from '@/connection/describe'
import { accountSource, userSource } from '@/connection/sources'
import { connectionLoadFailure } from '@/databases/messages'

/** Whose connection it is: a management account of an instance, or an application database user. */
export type CredentialKind = 'account' | 'user'

interface ConnectionBodyProps {
  source: ConnectionSource | undefined
  error: CombinedError | undefined
}

/** What the panel is until the service has answered: a loading line, why it could not, or the panel. */
const ConnectionBody = ({ source, error }: ConnectionBodyProps) => {
  if (source !== undefined) return <ConnectionPanel source={source} />

  return error === undefined ? (
    <Loading label="Loading the connection details…" />
  ) : (
    <FormError message={connectionLoadFailure(error)} />
  )
}

/** Always asked of the service (`network-only`): the instance's nodes may have changed since the page was read. */
const AccountConnection = ({ id }: { id: string }) => {
  const [{ data, error }] = useQuery({
    query: DbAccountConnectionDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const account = data?.dbAccount

  return <ConnectionBody source={account === undefined ? undefined : accountSource(account)} error={error} />
}

/** Always asked of the service (`network-only`), for the reason above. */
const UserConnection = ({ id }: { id: string }) => {
  const [{ data, error }] = useQuery({
    query: AppDatabaseUserConnectionDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const user = data?.appDatabaseUser

  return <ConnectionBody source={user === undefined ? undefined : userSource(user)} error={error} />
}

interface ConnectionDisclosureProps {
  kind: CredentialKind
  /** The id of the account or the user. */
  id: string
  /** Names the button and the panel for a screen reader: the username, with the database when the page lists several. */
  label: string
}

/**
 * A "Connection" button that opens the connection panel of a credential under it, and closes it. The panel asks the service for what it
 * needs only when it is opened, and everything it holds (the data, a revealed password) goes when it is closed.
 */
export const ConnectionDisclosure = ({ kind, id, label }: ConnectionDisclosureProps) => {
  const [open, setOpen] = useState(false)

  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button
          variant="ghost"
          aria-expanded={open}
          aria-label={`${open ? 'Hide' : 'Show'} connection of ${label}`}
          onClick={() => {
            setOpen((value) => !value)
          }}
        >
          {open ? 'Hide connection' : 'Connection'}
        </Button>
      </div>
      {open ? (
        <section aria-label={`Connection of ${label}`} className="rounded-box border border-line bg-canvas p-3">
          {kind === 'account' ? <AccountConnection id={id} /> : <UserConnection id={id} />}
        </section>
      ) : null}
    </div>
  )
}

import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { LinkSubdomainDatabaseUserDocument } from '@/api/operations/adminResource/linkSubdomainDatabaseUser'
import { UnlinkSubdomainDatabaseUserDocument } from '@/api/operations/adminResource/unlinkSubdomainDatabaseUser'
import { ConnectionDisclosure } from '@/components/connection/ConnectionDisclosure'
import { CreateUserForm } from '@/components/domains/CreateUserForm'
import { LinkUserForm } from '@/components/domains/LinkUserForm'
import { StoredPassword } from '@/components/instances/StoredPassword'
import { Badge } from '@/components/ui/Badge'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconLink, IconUnlink, IconUserPlus } from '@/components/ui/icons'
import { CREATED_NOT_LINKED, linkFailure, unlinkFailure } from '@/databases/messages'
import type { EngineName } from '@/instances/engines'
import { ENGINE_LABEL } from '@/instances/engines'
import { useToasts } from '@/lib/toasts'

interface LinkedUser {
  readonly id: string
  readonly databaseName: string
  readonly idDbInstance: string
  readonly instanceName: string
  readonly engine: EngineName
  readonly username: string
  readonly hasPassword: boolean
  readonly secretId: string | null
}

export interface SubdomainDatabasesProps {
  /** The subdomain the users are linked to: its id, and its name as a person reads it. */
  subdomain: { readonly id: string; readonly unicodeFqdn: string }
  /** The application database users the subdomain uses, as the service answers them: never a password. */
  users: readonly LinkedUser[]
  /** Called after anything was linked, unlinked or made: the page asks the service for the domain again. */
  onChanged: () => void
}

/** The one form that is open: a subdomain has at most one at a time, and opening another drops the first. */
type Editor = 'link' | 'create'

/**
 * The application database users a subdomain uses: which database on which instance, with the password (`StoredPassword`) and a
 * connection panel for each, and what can be done in place: link an existing user, make a database and a user and link them, unlink. Unlinking only ends the subdomain's use of the
 * user: the user and its password stay where they are. Every change is followed by a new read of the domain (`onChanged`).
 */
export const SubdomainDatabases = ({ subdomain, users, onChanged }: SubdomainDatabasesProps) => {
  const client = useClient()
  const [editor, setEditor] = useState<Editor | null>(null)
  /** Why the user with this id could not be unlinked. */
  const [problem, setProblem] = useState<{ readonly id: string; readonly message: string } | null>(null)
  const toasts = useToasts()

  const open = (next: Editor) => {
    setProblem(null)
    setEditor(next)
  }

  const close = () => {
    setEditor(null)
  }

  const link = async (idAppDatabaseUser: string): Promise<string | null> => {
    const variables = { idSubdomain: subdomain.id, idAppDatabaseUser }
    const result = await client.mutation(LinkSubdomainDatabaseUserDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.linkSubdomainDatabaseUser !== true) return linkFailure(result.error)

    setEditor(null)
    onChanged()
    return null
  }

  // The user exists now, so a form that stayed open would make it twice: when the link fails the form goes, a toast says where the user is.
  const created = async (idAppDatabaseUser: string) => {
    if ((await link(idAppDatabaseUser)) === null) return

    setEditor(null)
    toasts.show({ message: CREATED_NOT_LINKED, tone: 'error' })
    onChanged()
  }

  const unlink = async (idAppDatabaseUser: string) => {
    const variables = { idSubdomain: subdomain.id, idAppDatabaseUser }
    const result = await client.mutation(UnlinkSubdomainDatabaseUserDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.unlinkSubdomainDatabaseUser === undefined) {
      setProblem({ id: idAppDatabaseUser, message: unlinkFailure(result.error) })
      return
    }

    setProblem(null)
    onChanged()
  }

  return (
    <section aria-label={`Databases of ${subdomain.unicodeFqdn}`} className="flex flex-col gap-2 border-l border-line pl-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Databases</p>
        <div className="flex gap-2">
          <IconButton
            label={`Link existing user to ${subdomain.unicodeFqdn}`}
            tooltip="Link existing user"
            onClick={() => {
              open('link')
            }}
          >
            <IconLink />
          </IconButton>
          <IconButton
            label={`New database user for ${subdomain.unicodeFqdn}`}
            tooltip="New database user"
            onClick={() => {
              open('create')
            }}
          >
            <IconUserPlus />
          </IconButton>
        </div>
      </div>

      {editor === 'link' ? <LinkUserForm onLink={link} onCancel={close} /> : null}
      {editor === 'create' ? <CreateUserForm onCreated={created} onCancel={close} /> : null}

      {users.length === 0 ? (
        <p className="text-sm text-ink-muted">No database users.</p>
      ) : (
        <ul aria-label={`Database users of ${subdomain.unicodeFqdn}`} className="flex flex-col gap-3">
          {users.map((user) => (
            <li key={user.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col text-sm">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{user.username}</span>
                    <Badge tone="neutral">{ENGINE_LABEL[user.engine]}</Badge>
                    {user.hasPassword ? null : <Badge tone="neutral">No password</Badge>}
                  </span>
                  <span className="text-ink-muted">
                    Database {user.databaseName} on{' '}
                    <Link to="/instances/$id" params={{ id: user.idDbInstance }} className="text-brand underline">
                      {user.instanceName}
                    </Link>
                  </span>
                </div>
                <IconButton
                  label={`Unlink user ${user.username} of ${user.databaseName} from ${subdomain.unicodeFqdn}`}
                  tooltip="Unlink user"
                  onClick={() => void unlink(user.id)}
                >
                  <IconUnlink />
                </IconButton>
              </div>
              {problem?.id === user.id ? <FormError message={problem.message} /> : null}
              <StoredPassword secretId={user.secretId} owner={`${user.username} of ${user.databaseName}`} />
              <ConnectionDisclosure kind="user" id={user.id} label={`${user.username} of ${user.databaseName}`} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

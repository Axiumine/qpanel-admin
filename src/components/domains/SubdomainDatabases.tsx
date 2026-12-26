import { Link } from '@tanstack/react-router'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { LinkSubdomainDatabaseUserDocument } from '@/api/operations/adminResource/linkSubdomainDatabaseUser'
import { UnlinkSubdomainDatabaseUserDocument } from '@/api/operations/adminResource/unlinkSubdomainDatabaseUser'
import { CreateUserForm } from '@/components/domains/CreateUserForm'
import { LinkUserForm } from '@/components/domains/LinkUserForm'
import type { CredentialColumn, ListedCredential } from '@/components/instances/CredentialTable'
import { CredentialTable } from '@/components/instances/CredentialTable'
import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'
import { IconLink, IconUnlink, IconUserPlus } from '@/components/ui/icons'
import { OneLine } from '@/components/ui/OneLine'
import { CREATED_NOT_LINKED, linkFailure, unlinkFailure } from '@/databases/messages'
import type { EngineName } from '@/instances/engines'
import { ENGINE_LABEL } from '@/instances/engines'
import { focusFirstField } from '@/lib/focusFirstField'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'

interface LinkedUser extends ListedCredential {
  readonly databaseName: string
  readonly idDbInstance: string
  readonly instanceName: string
  readonly engine: EngineName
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

/** Which database each user is of, and on which instance: what a table of linked users has beyond what every table of credentials does. */
const linkedUserColumns = (): readonly CredentialColumn<LinkedUser>[] => [
  {
    header: 'Database',
    // The user and its roles take their room first: this one and the instance's are cut sooner.
    sizing: 'w-[12%] max-w-0',
    value: (user) => user.databaseName,
    cell: (user) => <OneLine>{user.databaseName}</OneLine>
  },
  {
    header: 'Instance',
    // Room for the engine and the start of the name.
    sizing: 'w-[23%] max-w-0',
    value: (user) => user.instanceName,
    // The cell names the engine too.
    filterValue: (user) => `${user.instanceName} ${ENGINE_LABEL[user.engine]}`,
    cell: (user) => (
      // The cell is the measure of what stands in it: the engine shows beside the name only where the name keeps its room.
      <span className="@container flex items-center gap-2">
        <Link
          to="/instances/$id"
          params={{ id: user.idDbInstance }}
          title={`${user.instanceName} (${ENGINE_LABEL[user.engine]})`}
          className="min-w-0 truncate text-brand underline"
        >
          {user.instanceName}
        </Link>
        {/* Where there is no room beside the name, the engine is said by the name's tooltip, and to a screen reader. */}
        <span className="shrink-0 @max-[8.5rem]:sr-only">
          <Badge tone="neutral">{ENGINE_LABEL[user.engine]}</Badge>
        </span>
      </span>
    )
  }
]

/** A user's name with its database's: a subdomain may use two users of one name. */
const nameOf = (user: LinkedUser): string => `${user.username} of ${user.databaseName}`

/**
 * The application database users a subdomain uses, a table with a line each (`CredentialTable`): the database and the instance it is on,
 * the roles, the password and, under each line, its connection strings, and what can be done in place: link an existing user, make a database and a user and
 * link them, unlink. Unlinking only ends the subdomain's use of the user: the user and its password stay where they are. Every change is
 * followed by a new read of the domain (`onChanged`).
 */
export const SubdomainDatabases = ({ subdomain, users, onChanged }: SubdomainDatabasesProps) => {
  const client = useClient()
  /** `problem` says why the user with this id could not be unlinked. */
  const { editor, problem, setProblem, open, close, done } = useOneEditor<Editor>(onChanged)
  const toasts = useToasts()

  const link = async (idAppDatabaseUser: string): Promise<string | null> => {
    const variables = { idSubdomain: subdomain.id, idAppDatabaseUser }
    const result = await client.mutation(LinkSubdomainDatabaseUserDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.linkSubdomainDatabaseUser !== true) return linkFailure(result.error)

    done()
    return null
  }

  // The user exists now, so a form that stayed open would make it twice: when the link fails the form goes, a toast says where the user is.
  const created = async (idAppDatabaseUser: string) => {
    if ((await link(idAppDatabaseUser)) === null) return

    toasts.show({ message: CREATED_NOT_LINKED, tone: 'error' })
    done()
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
        <h4 className="text-sm font-semibold">Databases</h4>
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

      {editor === 'link' ? <LinkUserForm onLink={(user) => link(user.id)} onCancel={close} /> : null}
      {editor === 'create' ? (
        <div ref={focusFirstField}>
          <CreateUserForm onCreated={created} onCancel={close} />
        </div>
      ) : null}

      {users.length === 0 ? (
        <p className="text-sm text-ink-muted">No database users.</p>
      ) : (
        <CredentialTable
          label={`Database users of ${subdomain.unicodeFqdn}`}
          kind="user"
          rows={users}
          nameOf={nameOf}
          columns={linkedUserColumns()}
          problem={problem}
          connectionsOpen
          actions={(user) => (
            <IconButton
              label={`Unlink user ${user.username} of ${user.databaseName} from ${subdomain.unicodeFqdn}`}
              tooltip="Unlink user"
              onClick={() => void unlink(user.id)}
            >
              <IconUnlink />
            </IconButton>
          )}
        />
      )}
    </section>
  )
}

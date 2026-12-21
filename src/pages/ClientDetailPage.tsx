import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { ArchiveClientDocument } from '@/api/operations/adminResource/archiveClient'
import { ClientDocument } from '@/api/operations/adminResource/client'
import { DeleteClientDocument } from '@/api/operations/adminResource/deleteClient'
import { UnarchiveClientDocument } from '@/api/operations/adminResource/unarchiveClient'
import { CLIENT_FIELD_GROUPS } from '@/clients/fields'
import { clientArchiveFailure, clientDeleteFailure, clientLoadFailure, clientUnarchiveFailure } from '@/clients/messages'
import { ClientDomains } from '@/components/clients/ClientDomains'
import { ClientNotes } from '@/components/clients/ClientNotes'
import { ClientTabs } from '@/components/clients/ClientTabs'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconArchive, IconPen, IconTrash, IconUnarchive } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { dayOf, EMPTY_CELL } from '@/lib/format'

/** What an action the admin took on the client said when it did not work. */
interface Problem {
  readonly message: string
  /** The client holds domains, so it cannot be deleted: the page offers to archive it instead. */
  readonly archivable: boolean
}

/** The route of this page, for its params. */
const route = getRouteApi('/app/clients/$id')

/**
 * `/clients/$id`: one client, with every field in its group, its notes, and what can be done to it: edit, archive or unarchive, delete.
 *
 * Always asked of the service (`network-only`), and asked again after every change that did not leave the page: an archive answers
 * the client and a note answers a note, but the page is drawn from the one query, so it asks for the client again.
 *
 * A client that holds domains cannot be deleted (`CONFLICT`): the page says so and offers the archive button right there, because
 * archiving is what the admin wanted when they could not delete.
 */
export const ClientDetailPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const editParams = { id }
  const client = useClient()
  const router = useRouter()
  const [problem, setProblem] = useState<Problem | null>(null)
  const [{ data, error }, reexecute] = useQuery({
    query: ClientDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const refresh = () => {
    reexecute()
  }

  /** Where an action ends: a refusal is shown, an answer clears it and the client is read again. */
  const report = (failure: string | null, archivable = false) => {
    setProblem(failure === null ? null : { message: failure, archivable })

    if (failure === null) refresh()
  }

  const archive = async () => {
    const result = await client.mutation(ArchiveClientDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    report(result.data?.archiveClient === undefined ? clientArchiveFailure(result.error) : null)
  }

  const unarchive = async () => {
    const result = await client.mutation(UnarchiveClientDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    report(result.data?.unarchiveClient === undefined ? clientUnarchiveFailure(result.error) : null)
  }

  const remove = async () => {
    const result = await client.mutation(DeleteClientDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteClient === true) {
      await router.navigate({ to: '/clients' })
      return
    }

    report(clientDeleteFailure(result.error), codeOf(result.error) === ERROR_CODE.conflict)
  }

  const saved = data?.client

  if (saved === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Client</h1>
        {error === undefined ? <Loading label="Loading the client…" /> : <FormError message={clientLoadFailure(error)} />}
      </div>
    )
  }

  const archivedAt = saved.archivedAt ?? null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{saved.legalName}</h1>
          {archivedAt === null ? null : <p className="text-sm text-ink-muted">Archived on {dayOf(archivedAt)}.</p>}
        </div>
        <div className="flex gap-2">
          <IconButton asChild label="Edit client">
            <Link to="/clients/$id/edit" params={editParams}>
              <IconPen />
            </Link>
          </IconButton>
          {archivedAt === null ? (
            <IconButton
              label="Archive client"
              onClick={() => {
                void archive()
              }}
            >
              <IconArchive />
            </IconButton>
          ) : (
            <IconButton
              label="Unarchive client"
              onClick={() => {
                void unarchive()
              }}
            >
              <IconUnarchive />
            </IconButton>
          )}
          <ConfirmDialog
            trigger={
              <IconButton variant="danger" label="Delete client">
                <IconTrash />
              </IconButton>
            }
            title="Delete this client?"
            description={`${saved.legalName} and its notes will be deleted. This cannot be undone.`}
            confirmText="Delete"
            confirmLabel="Delete client"
            confirmIcon={<IconTrash />}
            cancelLabel="Cancel deletion"
            onConfirm={() => void remove()}
          />
        </div>
      </div>

      <ClientTabs id={id} />

      {problem === null ? null : (
        <div className="flex flex-col items-start gap-2">
          <FormError message={problem.message} />
          {problem.archivable && archivedAt === null ? (
            // Not "Archive client": the button of that name is on the page too.
            <IconButton
              variant="primary"
              label="Archive client instead"
              onClick={() => {
                void archive()
              }}
            >
              <IconArchive />
            </IconButton>
          ) : null}
        </div>
      )}

      {CLIENT_FIELD_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="rounded-box border border-line bg-surface p-6">
          <h2 className="mb-4 text-lg font-semibold">{group.title}</h2>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {group.fields.map((field) => (
              <div key={field.name}>
                <dt className="text-xs text-ink-muted">{field.label}</dt>
                <dd className="text-sm break-words">{saved[field.name] ?? EMPTY_CELL}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <ClientDomains domains={saved.domains} />

      <p className="text-xs text-ink-muted">
        Created {dayOf(saved.createdAt)}. Last changed {dayOf(saved.updatedAt)}.
      </p>

      <ClientNotes clientId={id} notes={saved.notes} onChanged={refresh} />
    </div>
  )
}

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
import { DeleteButton } from '@/components/ui/DeleteButton'
import { DetailsSection } from '@/components/ui/Details'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconArchive, IconPen, IconUnarchive } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { RecordDates } from '@/components/ui/RecordDates'
import { dayOf, EMPTY_CELL } from '@/lib/format'
import { useErrorToast } from '@/lib/useErrorToast'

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
  const say = useErrorToast()
  /** Set when a delete was refused for the domains the client holds: the archive is offered in its place. */
  const [archivable, setArchivable] = useState(false)
  const [{ data, error }, reexecute] = useQuery({
    query: ClientDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const refresh = () => {
    reexecute()
  }

  /** Where an action ends: a refusal is said, an answer takes it away and the client is read again. */
  const report = (failure: string | null, offerArchive = false) => {
    say(failure)
    setArchivable(offerArchive)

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
        {error === undefined ? (
          <Loading label="Loading the client…" />
        ) : (
          <ContentError message={clientLoadFailure(error)} cause={error} />
        )}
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
          <DeleteButton
            action="Delete client"
            title="Delete this client?"
            description={`${saved.legalName} and its notes will be deleted. This cannot be undone.`}
            onConfirm={() => void remove()}
          />
        </div>
      </div>

      <ClientTabs id={id} />

      {archivable && archivedAt === null ? (
        // Not "Archive client": the button of that name is on the page too.
        <div>
          <IconButton
            variant="primary"
            label="Archive client instead"
            onClick={() => {
              void archive()
            }}
          >
            <IconArchive />
          </IconButton>
        </div>
      ) : null}

      <div className="card-grid">
        {CLIENT_FIELD_GROUPS.map((group) => (
          <DetailsSection
            key={group.title}
            title={group.title}
            lines={group.fields.map((field) => [field.label, saved[field.name] ?? EMPTY_CELL] as const)}
          />
        ))}
        <ClientDomains domains={saved.domains} />
      </div>

      <RecordDates createdAt={saved.createdAt} updatedAt={saved.updatedAt} />

      <ClientNotes clientId={id} notes={saved.notes} onChanged={refresh} />
    </div>
  )
}

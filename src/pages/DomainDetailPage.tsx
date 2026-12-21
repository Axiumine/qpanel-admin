import { getRouteApi, Link, useRouter } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { DeleteDomainDocument } from '@/api/operations/adminResource/deleteDomain'
import { DomainDocument } from '@/api/operations/adminResource/domain'
import { DomainTree } from '@/components/domains/DomainTree'
import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconTrash } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { NoteText } from '@/components/ui/NoteText'
import { domainDeleteFailure, domainLoadFailure } from '@/domains/messages'
import { priceText, termsText } from '@/domains/price'
import { dayOf, EMPTY_CELL } from '@/lib/format'

/** The route of this page, for its params. */
const route = getRouteApi('/app/domains/$id')

/**
 * `/domains/$id`: one domain with every field, and what can be done to it: edit, delete. Always asked of the service (`network-only`).
 *
 * The delete is asked first, and says what goes with the domain: its subdomains and their services. Below the details hangs the tree
 * (`DomainTree`): the subdomains, each with its services, added, rewritten and deleted in place; every change is followed by a new
 * read of the domain.
 */
export const DomainDetailPage = () => {
  const { id } = route.useParams()
  // The router merges the open route's params into a link's own, and this link goes to a page with the same id: `{}` is the same
  // address. The object is there for the types.
  // Stryker disable next-line ObjectLiteral: equivalent, see above
  const editParams = { id }
  const client = useClient()
  const router = useRouter()
  const [failure, setFailure] = useState<string | null>(null)
  const [{ data, error }, reexecute] = useQuery({
    query: DomainDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const refresh = () => {
    reexecute()
  }

  const remove = async () => {
    const result = await client.mutation(DeleteDomainDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteDomain === true) {
      await router.navigate({ to: '/domains' })
      return
    }

    setFailure(domainDeleteFailure(result.error))
  }

  const saved = data?.domain

  if (saved === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Domain</h1>
        {error === undefined ? <Loading label="Loading the domain…" /> : <FormError message={domainLoadFailure(error)} />}
      </div>
    )
  }

  const lines: readonly (readonly [string, ReactNode])[] = [
    ['Registrar', saved.registrarName],
    [
      'Client',
      <Link key="client" to="/clients/$id" params={{ id: saved.idClient }} className="text-brand underline">
        {saved.clientName}
      </Link>
    ],
    ['Expires on', dayOf(saved.expiresOn)],
    ['Price', priceText(saved.priceCents, saved.invoiceFrequency)],
    ['Days to pay', termsText(saved.paymentTermsDays)],
    ['Renews automatically', saved.autoRenew ? 'Yes' : 'No'],
    // A blank note is no note: a dash, which is not written in italic.
    ['Notes', saved.notes ? <NoteText key="notes">{saved.notes}</NoteText> : EMPTY_CELL]
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{saved.unicodeName}</h1>
          {saved.unicodeName === saved.name ? null : <p className="text-sm text-ink-muted">{saved.name}</p>}
          <div>
            <ExpiryBadge daysToExpiry={saved.daysToExpiry} />
          </div>
        </div>
        <div className="flex gap-2">
          <IconButton asChild label="Edit domain">
            <Link to="/domains/$id/edit" params={editParams}>
              <IconPen />
            </Link>
          </IconButton>
          <ConfirmDialog
            trigger={
              <IconButton variant="danger" label="Delete domain">
                <IconTrash />
              </IconButton>
            }
            title="Delete this domain?"
            description="Deleting this domain also deletes its subdomains and services. This cannot be undone."
            confirmText="Delete"
            confirmLabel="Delete domain"
            confirmIcon={<IconTrash />}
            cancelLabel="Cancel deletion"
            onConfirm={() => void remove()}
          />
        </div>
      </div>

      {failure === null ? null : <FormError message={failure} />}

      <section aria-label="Details" className="rounded-box border border-line bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Details</h2>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
          {lines.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-ink-muted">{label}</dt>
              <dd className="text-sm break-words whitespace-pre-wrap">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <DomainTree domain={saved} subdomains={saved.subdomains} onChanged={refresh} />

      <p className="text-xs text-ink-muted">
        Created {dayOf(saved.createdAt)}. Last changed {dayOf(saved.updatedAt)}.
      </p>
    </div>
  )
}

import { Link } from '@tanstack/react-router'

import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { aLabelTitle } from '@/domains/names'
import { dayOf } from '@/lib/format'

interface ClientDomain {
  readonly id: string
  readonly name: string
  readonly unicodeName: string
  readonly expiresOn: string
  readonly daysToExpiry: number
}

/** The domains a client holds, by name, each a link to its page with the day it expires and how long it has left. */
export const ClientDomains = ({ domains }: { domains: readonly ClientDomain[] }) => (
  <section aria-label="Domains" className="rounded-box border border-line bg-surface p-6">
    <h2 className="mb-4 text-lg font-semibold">Domains</h2>
    {domains.length === 0 ? (
      <p className="text-sm text-ink-muted">No domains.</p>
    ) : (
      <ul aria-label="Client domains" className="flex flex-col gap-2">
        {domains.map((domain) => (
          <li key={domain.id} className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              to="/domains/$id"
              params={{ id: domain.id }}
              title={aLabelTitle(domain.unicodeName, domain.name)}
              className="text-brand underline"
            >
              {domain.unicodeName}
            </Link>
            <span className="text-ink-muted">Expires {dayOf(domain.expiresOn)}</span>
            <ExpiryBadge daysToExpiry={domain.daysToExpiry} />
          </li>
        ))}
      </ul>
    )}
  </section>
)

import { Link } from '@tanstack/react-router'

import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { asPublic } from '@/domains/kind'
import { aLabelTitle } from '@/domains/names'
import { dayOf } from '@/lib/format'

interface ClientDomain {
  readonly id: string
  readonly kind: 'PUBLIC' | 'LAN'
  readonly name: string
  readonly unicodeName: string
  readonly expiresOn?: string | null
  readonly daysToExpiry?: number | null
}

const DomainLink = ({ domain }: { domain: ClientDomain }) => (
  <Link
    to="/domains/$id"
    params={{ id: domain.id }}
    title={aLabelTitle(domain.unicodeName, domain.name)}
    className="text-brand underline"
  >
    {domain.unicodeName}
  </Link>
)

/**
 * The domains a client holds, by name, each a link to its page with the day it expires and how long it has left; then, when it has
 * any, its LAN websites, which have no expiry.
 */
export const ClientDomains = ({ domains }: { domains: readonly ClientDomain[] }) => {
  const publicOnes = domains.filter((domain) => domain.kind === 'PUBLIC').map(asPublic)
  const websites = domains.filter((domain) => domain.kind === 'LAN')

  return (
    <>
      <section aria-label="Domains" className="rounded-box border border-line bg-surface p-6">
        <h2 className="mb-4 text-lg font-semibold">Domains</h2>
        {publicOnes.length === 0 ? (
          <p className="text-sm text-ink-muted">No domains.</p>
        ) : (
          <ul aria-label="Client domains" className="flex flex-col gap-2">
            {publicOnes.map((domain) => (
              <li key={domain.id} className="flex flex-wrap items-center gap-3 text-sm">
                <DomainLink domain={domain} />
                <span className="text-ink-muted">Expires {dayOf(domain.expiresOn)}</span>
                <ExpiryBadge daysToExpiry={domain.daysToExpiry} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {websites.length === 0 ? null : (
        <section aria-label="LAN websites" className="rounded-box border border-line bg-surface p-6">
          <h2 className="mb-4 text-lg font-semibold">LAN websites</h2>
          <ul aria-label="Client LAN websites" className="flex flex-col gap-2">
            {websites.map((domain) => (
              <li key={domain.id} className="text-sm">
                <DomainLink domain={domain} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

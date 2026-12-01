import { Link } from '@tanstack/react-router'

import { aLabelTitle } from '@/domains/names'

/** A subdomain that uses a database, as the instance's read answers it. */
export interface LinkedSubdomain {
  readonly id: string
  readonly idDomain: string
  readonly fqdn: string
  readonly unicodeFqdn: string
}

interface DatabaseSubdomainsProps {
  /** The database's name. */
  database: string
  subdomains: readonly LinkedSubdomain[]
}

/** The subdomains that use a user of a database, each a link to its domain's page. */
export const DatabaseSubdomains = ({ database, subdomains }: DatabaseSubdomainsProps) => (
  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
    <h4 className="font-semibold">Used by</h4>
    {subdomains.length === 0 ? (
      <p className="text-ink-muted">No subdomain.</p>
    ) : (
      <ul aria-label={`Subdomains using ${database}`} className="flex flex-wrap gap-x-3 gap-y-1">
        {subdomains.map((subdomain) => (
          <li key={subdomain.id}>
            <Link
              to="/domains/$id"
              params={{ id: subdomain.idDomain }}
              title={aLabelTitle(subdomain.unicodeFqdn, subdomain.fqdn)}
              className="break-all text-brand underline"
            >
              {subdomain.unicodeFqdn}
            </Link>
          </li>
        ))}
      </ul>
    )}
  </div>
)

import { getRouteApi, Link } from '@tanstack/react-router'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ClientHeadingDocument } from '@/api/operations/adminResource/clientHeading'
import { ClientStatisticsDocument } from '@/api/operations/adminResource/clientStatistics'
import { ClientTabs } from '@/components/clients/ClientTabs'
import { ExpiryBadge } from '@/components/domains/ExpiryBadge'
import { AppDatabaseGrid } from '@/components/stats/AppDatabaseGrid'
import { Panel } from '@/components/stats/Panel'
import { StatCard, StatCards } from '@/components/stats/StatCards'
import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import { formatEur } from '@/domains/money'
import { ENGINES } from '@/instances/engines'
import { dayOf } from '@/lib/format'
import { clientStatsLoadFailure } from '@/stats/messages'

/** The route of this page, for its params. */
const route = getRouteApi('/app/clients/$id/statistics')

/**
 * The figures of the client with this id and the name that heads them, asked of the service every time (`network-only`): two
 * requests, because the service takes one root field per operation. Nothing is shown until both have answered, and the first
 * refusal is the page's.
 */
const ClientStatistics = ({ id }: { id: string }) => {
  const [{ data: heading, error: headingError }] = useQuery({
    query: ClientHeadingDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const [{ data, error: statsError }] = useQuery({
    query: ClientStatisticsDocument,
    variables: { id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const error = headingError ?? statsError

  if (!heading || !data) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-semibold">Client statistics</h1>
        {error === undefined ? (
          <Loading label="Loading the statistics…" />
        ) : (
          <ContentError message={clientStatsLoadFailure(error)} cause={error} />
        )}
      </div>
    )
  }

  const { client } = heading
  const { clientStats: stats } = data
  const next = stats.nextExpiry

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{client.legalName}</h1>
      <ClientTabs id={id} />

      <StatCards>
        <StatCard label="Domains">{stats.domains}</StatCard>
        <StatCard label="Subdomains">{stats.subdomains}</StatCard>
        <StatCard label="Services">{stats.services}</StatCard>
        <StatCard label="Notes">{stats.notes}</StatCard>
        <StatCard label="Yearly recurring revenue">{formatEur(stats.yearlyCents)}</StatCard>
        <StatCard label="One-off revenue">{formatEur(stats.oneOffCents)}</StatCard>
      </StatCards>

      <Panel title="Next expiry">
        {next ? (
          <p className="flex flex-wrap items-center gap-3 text-sm">
            <Link to="/domains/$id" params={{ id: next.domainId }} className="text-brand underline">
              {next.domainName}
            </Link>
            <span>{dayOf(next.expiresOn)}</span>
            <ExpiryBadge daysToExpiry={next.daysToExpiry} />
          </p>
        ) : (
          <p className="text-sm text-ink-muted">This client has no domain.</p>
        )}
      </Panel>

      <Panel title="Application databases">
        <p className="text-xs text-ink-muted">The databases linked to this client's subdomains.</p>
        <AppDatabaseGrid rows={stats.appDatabases} engines={ENGINES} />
      </Panel>
    </div>
  )
}

/**
 * `/clients/$id/statistics`: the figures of one client. The router mounts the page anew for another id (`createAppRouter`), so the
 * figures of one client are never shown under the address of another while the second is on its way.
 */
export const ClientStatisticsPage = () => {
  const { id } = route.useParams()

  return <ClientStatistics id={id} />
}

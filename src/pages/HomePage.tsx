import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { GlobalStatsDocument } from '@/api/operations/adminResource/globalStats'
import { Dashboard } from '@/components/stats/Dashboard'
import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import { STATS_LOAD_UNAVAILABLE } from '@/stats/messages'

/**
 * `/`: the dashboard, the figures of everything the agency keeps. Always asked of the service (`network-only`): the service counts
 * again on every call, and a figure from before the admin's last change would be wrong.
 */
export const HomePage = () => {
  const [{ data, error }] = useQuery({
    query: GlobalStatsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const stats = data?.globalStats

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      {error === undefined ? null : <ContentError message={STATS_LOAD_UNAVAILABLE} cause={error} />}

      {stats === undefined && error === undefined ? <Loading label="Loading the statistics…" /> : null}

      {stats === undefined ? null : <Dashboard stats={stats} />}
    </div>
  )
}

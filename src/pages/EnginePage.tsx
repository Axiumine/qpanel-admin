import { getRouteApi, Link } from '@tanstack/react-router'
import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { EngineStatsDocument } from '@/api/operations/adminResource/engineStats'
import { AppDatabaseGrid } from '@/components/stats/AppDatabaseGrid'
import { FigureTable } from '@/components/stats/FigureTable'
import { Panel } from '@/components/stats/Panel'
import { StatCard, StatCards } from '@/components/stats/StatCards'
import { ContentError } from '@/components/ui/ErrorToast'
import { Loading } from '@/components/ui/Loading'
import { ENGINE_LABEL, engineBySlug, type EngineName } from '@/instances/engines'
import { ENGINE_WORDS } from '@/instances/words'
import { NO_SUCH_ENGINE, STATS_LOAD_UNAVAILABLE } from '@/stats/messages'

/** The route of this page, for its params. */
const route = getRouteApi('/app/engines/$engine')

/** The figures of one engine, asked of the service every time (`network-only`). */
const EngineStatistics = ({ engine }: { engine: EngineName }) => {
  const [{ data, error }] = useQuery({
    query: EngineStatsDocument,
    variables: { engine },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const stats = data?.engineStats
  const words = ENGINE_WORDS[engine]

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{ENGINE_LABEL[engine]}</h1>

      {error === undefined ? null : <ContentError message={STATS_LOAD_UNAVAILABLE} cause={error} />}

      {stats === undefined && error === undefined ? <Loading label="Loading the statistics…" /> : null}

      {stats === undefined ? null : (
        <>
          <StatCards>
            <StatCard label="Instances">{stats.instances}</StatCard>
            <StatCard label="Nodes">{stats.nodes}</StatCard>
            <StatCard label="Datacenters">{stats.datacenters}</StatCard>
            <StatCard label="Management accounts">{stats.accounts}</StatCard>
            <StatCard label="Clients using it">{stats.clients}</StatCard>
          </StatCards>

          <div className="panel-grid">
            <Panel title="Versions">
              {stats.versions.length === 0 ? (
                <p className="text-sm text-ink-muted">No instances yet.</p>
              ) : (
                <FigureTable
                  label="Instances by version"
                  headers={['Version', 'Instances']}
                  kinds={{ Instances: 'number' }}
                  // Keyed by place: a version is free text, and one typed as `Unknown` would share a key with the unknown ones.
                  rows={stats.versions.map((row, index) => ({
                    key: String(index),
                    cells: [{ value: row.version ?? null, content: row.version ?? 'Unknown' }, { value: row.instances }]
                  }))}
                />
              )}
            </Panel>

            <Panel title={words.databasesTitle}>
              <AppDatabaseGrid rows={stats.appDatabases} engines={[engine]} words={words} />
            </Panel>
          </div>
        </>
      )}
    </div>
  )
}

/**
 * `/engines/$engine`: the figures of one database engine, named in the address in lower case (`/engines/postgres`). An address that
 * names none says so and asks nothing. The router mounts the page anew for another engine (`createAppRouter`), so the figures of one
 * are never shown under the name of another.
 */
export const EnginePage = () => {
  const { engine: slug } = route.useParams()
  const engine = engineBySlug(slug)

  if (engine === undefined) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-2xl font-semibold">Engine</h1>
        <ContentError message={NO_SUCH_ENGINE} />
        <Link to="/" className="text-brand underline">
          Back to the dashboard
        </Link>
      </div>
    )
  }

  return <EngineStatistics engine={engine} />
}

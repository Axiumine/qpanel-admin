import { ENVIRONMENT_LABEL, type EnvironmentName, ENVIRONMENTS } from '@/domains/environment'
import { ENGINE_LABEL, type EngineName } from '@/instances/engines'
import { EMPTY_CELL } from '@/lib/format'

/** One of the service's rows: an engine's databases and users in one environment, `null` for the instances that serve several. */
export interface AppDatabaseRow {
  readonly engine: EngineName
  readonly environment: EnvironmentName | null
  readonly databases: number
  readonly users: number
}

/** The columns: each environment, then the instances that serve more than one. */
const COLUMNS = [...ENVIRONMENTS, null] as const

const columnLabel = (environment: EnvironmentName | null): string =>
  environment === null ? 'Shared' : ENVIRONMENT_LABEL[environment]

const cellText = (row: AppDatabaseRow | undefined): string =>
  row === undefined ? EMPTY_CELL : `${String(row.databases)} / ${String(row.users)}`

interface AppDatabaseGridProps {
  /** The service's rows: one for each engine and environment. */
  rows: readonly AppDatabaseRow[]
  /** The engines to show, a line each. */
  engines: readonly EngineName[]
}

/** How many application databases and database users there are, by engine and by environment. */
export const AppDatabaseGrid = ({ rows, engines }: AppDatabaseGridProps) => (
  <div className="overflow-x-auto">
    <table aria-label="Application databases by engine and environment" className="w-full text-left text-sm">
      <caption className="pb-2 text-left text-xs text-ink-muted">
        Databases / users. Shared: instances that serve more than one environment.
      </caption>
      <thead>
        <tr className="border-b border-line">
          <th scope="col" className="px-3 py-2 font-semibold">
            Engine
          </th>
          {COLUMNS.map((environment) => (
            <th key={columnLabel(environment)} scope="col" className="px-3 py-2 font-semibold">
              {columnLabel(environment)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {engines.map((engine) => (
          <tr key={engine} className="border-b border-line last:border-b-0">
            <th scope="row" className="px-3 py-2 font-medium">
              {ENGINE_LABEL[engine]}
            </th>
            {COLUMNS.map((environment) => (
              <td key={columnLabel(environment)} className="px-3 py-2 whitespace-nowrap">
                {cellText(rows.find((row) => row.engine === engine && row.environment === environment))}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

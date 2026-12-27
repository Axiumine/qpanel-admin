import type { GlobalStatsQuery, SecretPurpose } from '@gql/adminResource/graphql'
import { Link } from '@tanstack/react-router'

import { AppDatabaseGrid } from '@/components/stats/AppDatabaseGrid'
import { BarList } from '@/components/stats/BarList'
import { FigureTable } from '@/components/stats/FigureTable'
import { Panel } from '@/components/stats/Panel'
import { StatCard, StatCards } from '@/components/stats/StatCards'
import { formatEur } from '@/domains/money'
import { ENGINE_KEY, ENGINE_LABEL, ENGINES } from '@/instances/engines'
import { countOf } from '@/lib/format'

type Stats = GlobalStatsQuery['globalStats']

/** Whose password it is, in the admin's words. */
const PASSWORD_OWNER: Record<SecretPurpose, string> = {
  DB_ACCOUNT_PASSWORD: 'Management accounts',
  APP_DATABASE_USER_PASSWORD: 'Application database users',
  SSH_USER_PASSWORD: 'SSH users',
  SSH_USER_OTP: 'SSH one-time code secrets',
  SSH_KEY_PRIVATE_KEY: 'SSH private keys',
  SSH_KEY_PASSPHRASE: 'SSH key passphrases',
  SSH_KEY_PIN: 'SSH security key PINs',
  SSH_IDENTITY_PRIVATE_KEY: 'Shared identity private keys',
  SSH_IDENTITY_PASSPHRASE: 'Shared identity passphrases',
  SSH_IDENTITY_PIN: 'Shared identity PINs',
  DATACENTER_PROVIDER_PASSWORD: 'Datacenter provider passwords',
  SERVICE_CREDENTIAL_SECRET: 'Service credentials',
  SYSTEM_USER_PASSWORD: 'System users'
}

/** The name of the last line of the old passwords, the sum of the others. */
const TOTAL = 'Total'

const Expiry = ({ expiry }: { expiry: Stats['expiry'] }) => (
  <Panel title="Domain expiry">
    <BarList
      label="Domains by expiry"
      bars={[
        { label: 'Expired', value: expiry.expired, text: countOf(expiry.expired, 'domain') },
        { label: 'Within 30 days', value: expiry.within30Days, text: countOf(expiry.within30Days, 'domain') },
        { label: 'Within 60 days', value: expiry.within60Days, text: countOf(expiry.within60Days, 'domain') },
        { label: 'Within 90 days', value: expiry.within90Days, text: countOf(expiry.within90Days, 'domain') }
      ]}
    />
    <p className="text-xs text-ink-muted">
      Counted from today (UTC). Each window includes the shorter ones, and a domain that has expired is in none of them.
    </p>
  </Panel>
)

const OldPasswords = ({ old }: { old: Stats['staleCredentials'] }) => (
  <Panel title="Passwords older than 12 months">
    <FigureTable
      label="Old passwords by owner"
      headers={['Belongs to', 'Passwords']}
      kinds={{ 'Belongs to': 'choice', Passwords: 'number' }}
      rows={old.byPurpose.map((row) => ({
        key: row.purpose,
        cells: [{ value: PASSWORD_OWNER[row.purpose] }, { value: row.count }]
      }))}
      totals={[{ key: TOTAL, cells: [{ value: TOTAL }, { value: old.total }] }]}
    />
    <p className="text-xs text-ink-muted">
      Stored passwords that have not changed for more than 12 months (UTC). Replacing the master key does not change a password.
    </p>
  </Panel>
)

const Revenue = ({ revenue }: { revenue: Stats['revenue'] }) => (
  <Panel title="Revenue">
    <StatCards>
      <StatCard label="Yearly recurring revenue">{formatEur(revenue.yearlyCents)}</StatCard>
      <StatCard label="One-off revenue">{formatEur(revenue.oneOffCents)}</StatCard>
    </StatCards>

    <h3 className="font-semibold">Yearly revenue by registrar</h3>
    <p className="text-xs text-ink-muted">Domains only: a service has no registrar.</p>
    {revenue.byRegistrar.length === 0 ? (
      <p className="text-sm text-ink-muted">No registrars yet.</p>
    ) : (
      <BarList
        label="Yearly revenue by registrar"
        bars={revenue.byRegistrar.map((registrar) => ({
          label: registrar.name,
          value: registrar.yearlyCents,
          text: `${formatEur(registrar.yearlyCents)} a year, ${formatEur(registrar.oneOffCents)} one-off, ${countOf(registrar.domains, 'domain')}`
        }))}
      />
    )}

    <h3 className="font-semibold">Top clients</h3>
    {revenue.topClients.length === 0 ? (
      <p className="text-sm text-ink-muted">No client has yearly revenue yet.</p>
    ) : (
      <FigureTable
        label="Top clients"
        headers={['Client', 'Yearly revenue', 'One-off revenue']}
        kinds={{ 'Yearly revenue': 'money', 'One-off revenue': 'money' }}
        rows={revenue.topClients.map((client) => ({
          key: client.id,
          cells: [
            {
              value: client.legalName,
              content: (
                <Link to="/clients/$id" params={{ id: client.id }} className="text-brand underline">
                  {client.legalName}
                </Link>
              )
            },
            { value: client.yearlyCents, content: formatEur(client.yearlyCents) },
            { value: client.oneOffCents, content: formatEur(client.oneOffCents) }
          ]
        }))}
      />
    )}
  </Panel>
)

/** Everything the dashboard shows of the service's figures, a panel for each kind. */
export const Dashboard = ({ stats }: { stats: Stats }) => (
  <>
    <StatCards>
      <StatCard label="Active clients">{stats.clients.active}</StatCard>
      <StatCard label="Archived clients">{stats.clients.archived}</StatCard>
      <StatCard label="Domains">{stats.domains}</StatCard>
      <StatCard label="Subdomains">{stats.subdomains}</StatCard>
      <StatCard label="Services">{stats.services}</StatCard>
      <StatCard label="Datacenters">{stats.datacenters}</StatCard>
    </StatCards>

    <div className="panel-grid">
      <Expiry expiry={stats.expiry} />
      <OldPasswords old={stats.staleCredentials} />
      <Revenue revenue={stats.revenue} />

      <Panel title="Database instances">
        <FigureTable
          label="Database instances by engine"
          headers={['Engine', 'Instances', 'Nodes']}
          kinds={{ Engine: 'choice', Instances: 'number', Nodes: 'number' }}
          rows={stats.instances.map((row) => ({
            key: row.engine,
            cells: [
              {
                value: ENGINE_LABEL[row.engine],
                content: (
                  <Link to="/engines/$engine" params={{ engine: ENGINE_KEY[row.engine] }} className="text-brand underline">
                    {ENGINE_LABEL[row.engine]}
                  </Link>
                )
              },
              { value: row.instances },
              { value: row.nodes }
            ]
          }))}
        />
      </Panel>

      <Panel title="Application databases">
        <AppDatabaseGrid rows={stats.appDatabases} engines={ENGINES} />
      </Panel>
    </div>
  </>
)

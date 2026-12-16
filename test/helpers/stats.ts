const ENVIRONMENT_ORDER = ['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION', null] as const

/**
 * The rows of `appDatabases` for one engine, one for each environment and one for shared. The counts differ from cell to cell
 * (`seed + column` databases, one more user), so that a cell showing another cell's row shows.
 */
export const appDatabaseRows = (engine: string, seed: number) =>
  ENVIRONMENT_ORDER.map((environment, index) => ({ engine, environment, databases: seed + index, users: seed + index + 1 }))

/** The rows of all four engines, listed backwards: the page finds a cell by its engine and environment, not by its place. */
export const allAppDatabaseRows = () =>
  [
    ...appDatabaseRows('MONGODB', 10),
    ...appDatabaseRows('REDIS', 20),
    ...appDatabaseRows('POSTGRES', 30),
    ...appDatabaseRows('MYSQL', 40)
  ].reverse()

/** The answer of `globalStats`. */
export const globalStats = (overrides: Record<string, unknown> = {}) => ({
  data: {
    globalStats: {
      clients: { active: 12, archived: 3 },
      domains: 25,
      subdomains: 40,
      services: 31,
      datacenters: 4,
      instances: [
        { engine: 'MONGODB', instances: 2, nodes: 5 },
        { engine: 'REDIS', instances: 1, nodes: 6 },
        { engine: 'POSTGRES', instances: 3, nodes: 7 },
        { engine: 'MYSQL', instances: 0, nodes: 0 }
      ],
      appDatabases: allAppDatabaseRows(),
      expiry: { expired: 1, within30Days: 2, within60Days: 5, within90Days: 8 },
      staleCredentials: {
        total: 9,
        byPurpose: [
          { purpose: 'DB_ACCOUNT_PASSWORD', count: 7 },
          { purpose: 'APP_DATABASE_USER_PASSWORD', count: 2 }
        ]
      },
      revenue: {
        yearlyCents: 1234500,
        oneOffCents: 99,
        byRegistrar: [
          { id: 'reg-2', name: 'Gandi', domains: 20, yearlyCents: 100000, oneOffCents: 5000 },
          { id: 'reg-1', name: 'Aruba', domains: 1, yearlyCents: 25000, oneOffCents: 0 },
          { id: 'reg-3', name: 'OVH', domains: 0, yearlyCents: 0, oneOffCents: 0 }
        ],
        topClients: [
          { id: 'cli-1', legalName: 'Acme S.r.l.', yearlyCents: 90000, oneOffCents: 1250 },
          { id: 'cli-2', legalName: 'Beta S.p.A.', yearlyCents: 30000, oneOffCents: 0 }
        ]
      },
      ...overrides
    }
  }
})

/** The `revenue` of an agency that has sold nothing yet, with whatever the test gives it. */
export const noRevenue = (overrides: Record<string, unknown> = {}) => ({
  yearlyCents: 0,
  oneOffCents: 0,
  byRegistrar: [],
  topClients: [],
  ...overrides
})

/** The answer of the name that heads the client statistics page. */
export const clientHeading = (id = 'cli-1', legalName = 'Acme S.r.l.') => ({ data: { client: { id, legalName } } })

/** The answer of the client statistics page: the client's figures. */
export const clientStatistics = (overrides: Record<string, unknown> = {}) => ({
  data: {
    clientStats: {
      domains: 3,
      subdomains: 7,
      services: 5,
      notes: 2,
      yearlyCents: 123450,
      oneOffCents: 2500,
      nextExpiry: { domainId: 'dom-1', domainName: 'acme.example.test', expiresOn: '2026-12-10', daysToExpiry: 12 },
      appDatabases: allAppDatabaseRows(),
      ...overrides
    }
  }
})

/** The answer of `engineStats`. */
export const engineStats = (overrides: Record<string, unknown> = {}) => ({
  data: {
    engineStats: {
      instances: 4,
      nodes: 9,
      datacenters: 2,
      accounts: 6,
      clients: 5,
      versions: [
        { version: '17.2', instances: 3 },
        { version: null, instances: 1 }
      ],
      appDatabases: appDatabaseRows('POSTGRES', 30),
      ...overrides
    }
  }
})

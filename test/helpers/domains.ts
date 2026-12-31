/** A domain as `domains` answers it: the columns of the list. */
export const domainRow = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `dom-${String(number)}`,
  name: `domain-${String(number)}.example.test`,
  unicodeName: `domain-${String(number)}.example.test`,
  idRegistrar: 'reg-1',
  registrarName: `Registrar ${String(number)}`,
  idClient: 'cli-1',
  clientName: `Client ${String(number)} S.r.l.`,
  expiresOn: '2027-03-15',
  daysToExpiry: 107,
  priceCents: 1500,
  invoiceFrequency: 'ANNUAL',
  ...overrides
})

/** The answer of `domains`: a page of rows and how many match in all. */
export const domainsPage = (items: readonly unknown[], total = items.length) => ({ data: { domains: { total, items } } })

/** A LAN website as the second list of the domains page answers it: one of no client, unless told otherwise. */
export const lanRow = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `lan-${String(number)}`,
  name: `site-${String(number)}.example.lan`,
  unicodeName: `site-${String(number)}.example.lan`,
  idClient: null,
  clientName: null,
  ...overrides
})

/** `count` LAN websites numbered from `first`. */
export const lanRows = (first: number, count: number) => Array.from({ length: count }, (_, index) => lanRow(first + index))

/** `domain(id)` of a LAN website: no registrar, no expiry, nothing billed, and no client unless told otherwise. */
export const lanReply = (overrides: Record<string, unknown> = {}) =>
  domainReply({
    kind: 'LAN',
    name: 'app.example.lan',
    unicodeName: 'app.example.lan',
    idRegistrar: null,
    registrarName: null,
    idClient: null,
    clientName: null,
    expiresOn: null,
    daysToExpiry: null,
    priceCents: null,
    invoiceFrequency: null,
    paymentTermsDays: null,
    autoRenew: false,
    notes: null,
    ...overrides
  })

/** `count` domains numbered from `first`. */
export const domainRows = (first: number, count: number) => Array.from({ length: count }, (_, index) => domainRow(first + index))

/** A domain as `domain(id)` answers it, without its tree. */
export const savedDomain = (overrides: Record<string, unknown> = {}) => ({
  id: 'dom-1',
  kind: 'PUBLIC',
  name: 'xn--mller-kva.de',
  unicodeName: 'müller.de',
  idRegistrar: 'reg-1',
  registrarName: 'Registrar 1',
  idClient: 'cli-1',
  clientName: 'Acme S.r.l.',
  expiresOn: '2027-03-15',
  daysToExpiry: 107,
  priceCents: 12_000,
  invoiceFrequency: 'ANNUAL',
  paymentTermsDays: 30,
  autoRenew: true,
  notes: 'Renew with the hosting.',
  createdAt: '2026-11-28T09:30:00.000Z',
  updatedAt: '2026-11-29T10:00:00.000Z',
  subdomains: [],
  ...overrides
})

/** The answer of `domain`. */
export const domainReply = (overrides: Record<string, unknown> = {}) => ({ data: { domain: savedDomain(overrides) } })

/** The answer of `registrars` for a picker: the id and the name of each. */
export const registrarOptions = (names: readonly string[], total = names.length) => ({
  data: { registrars: { total, items: names.map((name, index) => ({ id: `reg-${String(index + 1)}`, name })) } }
})

/** The answer of `clients` for a picker: the id and the legal name of each. */
export const clientOptions = (names: readonly string[], total = names.length) => ({
  data: { clients: { total, items: names.map((legalName, index) => ({ id: `cli-${String(index + 1)}`, legalName })) } }
})

/** The answer of `registrars` for the icons of the list: `icons[0]` is `reg-1`'s, `null` a registrar with none. */
export const registrarIcons = (icons: readonly (string | null)[]) => ({
  data: { registrars: { items: icons.map((iconDataUrl, index) => ({ id: `reg-${String(index + 1)}`, iconDataUrl })) } }
})

/** Both pickers' answers, as the replies of a stub: three registrars and three clients. */
export const PICKERS = {
  RegistrarOptions: registrarOptions(['Registrar 1', 'Registrar 2', 'Registrar 3']),
  ClientOptions: clientOptions(['Acme S.r.l.', 'Beta S.p.A.', 'Gamma S.r.l.'])
}

/** A domain of a client, as `client(id)` answers it. */
export const clientDomain = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `dom-${String(number)}`,
  kind: 'PUBLIC',
  name: `domain-${String(number)}.example.test`,
  unicodeName: `domain-${String(number)}.example.test`,
  expiresOn: '2027-03-15',
  daysToExpiry: 107,
  ...overrides
})

/** A service as `domain(id)` answers it inside a subdomain. On no server, not invoiced on its own, no port, no notes, unless told otherwise. */
export const serviceRow = (idSubdomain: string, number: number, overrides: Record<string, unknown> = {}) => ({
  id: `svc-${String(number)}`,
  idSubdomain,
  name: `service-${String(number)}`,
  idServer: null,
  server: null,
  host: null,
  port: null,
  url: null,
  version: null,
  repositoryUrl: null,
  priceCents: null,
  invoiceFrequency: null,
  paymentTermsDays: null,
  notes: null,
  credentials: [],
  ...overrides
})

/** A credential of a service as `domain(id)` answers it: a control panel with its secret, nothing else filled, unless told otherwise. */
export const credentialRow = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `cred-${String(number)}`,
  kind: 'CONTROL_PANEL',
  label: `panel-${String(number)}`,
  url: null,
  username: null,
  secretId: `sec-cred-${String(number)}`,
  notes: null,
  ...overrides
})

/** A subdomain of `dom-1` as `domain(id)` answers it, with the services it is given. */
export const subdomainRow = (number: number, services: readonly unknown[] = [], overrides: Record<string, unknown> = {}) => ({
  id: `sub-${String(number)}`,
  idDomain: 'dom-1',
  label: `label${String(number)}`,
  fqdn: `label${String(number)}.xn--mller-kva.de`,
  unicodeFqdn: `label${String(number)}.müller.de`,
  environment: null,
  notes: null,
  services,
  databaseUsers: [],
  ...overrides
})

/** An application database user a subdomain uses, as `domain(id)` answers it inside the subdomain. */
export const linkedUser = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: `usr-${String(number)}`,
  idAppDatabase: 'db-1',
  databaseName: 'shop',
  idDbInstance: 'ins-1',
  instanceName: 'Main PostgreSQL',
  engine: 'POSTGRES',
  username: `app${String(number)}`,
  authDatabase: null,
  hostPattern: null,
  roles: [],
  unknownRoles: [],
  hasPassword: true,
  secretId: `sec-${String(number)}`,
  notes: null,
  ...overrides
})

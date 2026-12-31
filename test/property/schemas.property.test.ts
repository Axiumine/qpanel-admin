import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import type { z } from 'zod'

import { accountSchema, passwordVariables } from '@/accounts/schemas'
import { changeEmailSchema, createChangePasswordSchema, loginSchema, setupSchema } from '@/auth/schemas'
import { clientSchema, noteSchema } from '@/clients/schemas'
import { databaseNameSchema } from '@/databases/schemas'
import { datacenterProviderSchema } from '@/datacenters/providerSchemas'
import { datacenterSchema } from '@/datacenters/schemas'
import { normalizeServiceHost } from '@/domains/dns'
import { domainSchema, serviceSchema, subdomainSchema } from '@/domains/schemas'
import { ENGINES, hasSrvHost, hasTopology, nameFieldOf, TOPOLOGIES } from '@/instances/engines'
import { instanceSchemaFor, PARAMS_MAX_BYTES } from '@/instances/schemas'
import { registrarSchema } from '@/registrars/schemas'
import { serverSchema } from '@/servers/schemas'
import { endpointSchema, secretVariables, sshKeySchema, sshUserSchema, sshWaySchema } from '@/ssh/schemas'
import { systemUserSchema } from '@/systemUsers/schemas'

/** The schema of a form whose pickers have listed no server. */
const instanceSchema = instanceSchemaFor(new Map())

/** A mark no fixed sentence holds: an error that quotes what was typed carries it. */
const MARK = 'qzx9'

/** What a field can be typed with: junk that carries the mark, and values that reach the rules behind the first one. */
const typed = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 20 }).map((text) => `${MARK}${text}`),
  fc.string({ maxLength: 20 }).map((text) => `${text}${MARK}`),
  fc.constantFrom(
    '',
    ' ',
    '0',
    '1',
    '22',
    '366',
    '65536',
    '1,50',
    '2026-02-29',
    '2028-02-29',
    'localhost',
    '10.0.0.5',
    'fd00::1',
    'example.com',
    'a@b.co',
    'IT',
    'https://example.com',
    '\u0000'
  )
)

const rows = <Row>(row: fc.Arbitrary<Row>) => fc.array(row, { maxLength: 3 })

/** An object with these keys of a form's schema, each typed as `typed` is unless said otherwise. */
const form = (keys: readonly string[], others: Record<string, fc.Arbitrary<unknown>> = {}) =>
  fc.record({ ...Object.fromEntries(keys.map((key) => [key, typed])), ...others })

const frequency = fc.constantFrom('MONTHLY', 'ANNUAL', 'ONE_OFF')
const knock = fc.record({ port: typed, protocol: fc.constantFrom('TCP', 'UDP') })

const FORMS: readonly (readonly [name: string, schema: z.ZodType, input: fc.Arbitrary<unknown>])[] = [
  ['login', loginSchema, form(['email', 'password'], { rememberMe: fc.boolean() })],
  ['setup', setupSchema, form(['email', 'password', 'confirmPassword', 'setupToken'])],
  [
    'change password',
    createChangePasswordSchema('admin@example.com'),
    form(['currentPassword', 'newPassword', 'confirmPassword'])
  ],
  ['change email', changeEmailSchema, form(['newEmail', 'currentPassword'])],
  ['client', clientSchema, form(Object.keys(clientSchema.shape))],
  ['note', noteSchema, form(['body'])],
  [
    'domain',
    domainSchema,
    form(['name', 'idRegistrar', 'idClient', 'expiresOn', 'price', 'paymentTermsDays', 'notes'], {
      invoiceFrequency: frequency,
      autoRenew: fc.boolean()
    })
  ],
  ['subdomain', subdomainSchema('example.com'), form(['label', 'notes'], { environment: fc.constantFrom('', 'STAGING') })],
  [
    'service',
    serviceSchema,
    form(['name', 'idServer', 'host', 'port', 'notes', 'price', 'paymentTermsDays'], {
      invoiced: fc.boolean(),
      invoiceFrequency: frequency
    })
  ],
  [
    'instance',
    instanceSchema,
    form(['name', 'version', 'replicaSetName', 'srvHost', 'notes'], {
      engine: fc.constantFrom(...ENGINES),
      topology: fc.constantFrom(...TOPOLOGIES),
      environments: rows(fc.constantFrom('TESTING', 'PRODUCTION')),
      tls: fc.boolean(),
      params: rows(
        fc.record({
          key: fc.oneof(typed, fc.constantFrom('db', 'constructor', 'toString')),
          type: fc.constantFrom('text', 'number', 'boolean'),
          value: typed
        })
      ),
      nodes: rows(form(['idDatacenter', 'idServer', 'nodeRole'], { addresses: rows(form(['host', 'port'])) }))
    })
  ],
  ['account', accountSchema('MYSQL'), form(['username', 'authDatabase', 'hostPattern', 'password', 'notes'])],
  ['database name', databaseNameSchema({ engine: 'MONGODB', topology: 'STANDALONE' }), form(['name'])],
  ['datacenter', datacenterSchema, form(['name', 'idDatacenterProvider', 'region', 'notes'])],
  [
    'datacenter provider',
    datacenterProviderSchema,
    form(['name', 'websiteUrl', 'username', 'password', 'color'], { ownColor: fc.boolean() })
  ],
  [
    'server',
    serverSchema,
    form(
      [
        'name',
        'notes',
        'publicIpv4',
        'publicIpv6',
        'privateIpv4',
        'privateIpv6',
        'floatingIps',
        'model',
        'cpuKind',
        'cpuModel',
        'cpuCount',
        'cpuCores',
        'cpuThreads',
        'ramGb',
        'monthlyPrice',
        'monthlyPriceCurrency',
        'renewalMonths',
        'idIsoImage',
        'createdOn'
      ],
      {
        disks: rows(form(['sizeGb', 'technology', 'model', 'nvmeGen', 'sataSpeedMbps'])),
        networkCards: rows(form(['ports', 'speedMbps', 'model'])),
        raidGroups: rows(
          fc.record({
            kind: fc.constantFrom('HARDWARE', 'SOFTWARE'),
            level: fc.constantFrom('RAID1', 'RAID5'),
            disks: rows(form(['sizeGb', 'technology', 'model', 'nvmeGen', 'sataSpeedMbps']))
          })
        ),
        gpus: rows(form(['idGpu', 'quantity'])),
        reverseDns: fc.dictionary(typed, typed)
      }
    )
  ],
  ['registrar', registrarSchema, form(['name', 'websiteUrl'])],
  [
    'SSH endpoint',
    endpointSchema,
    form(['host', 'port', 'knockDelayMs', 'knockOpenSeconds', 'idJumpUser'], {
      knockSequence: rows(knock),
      knockCloseSequence: rows(knock)
    })
  ],
  ['SSH user', sshUserSchema, form(['username'])],
  ['SSH way', sshWaySchema, form(['password', 'otp', 'notes'])],
  ['system user', systemUserSchema, form(['username', 'password', 'shell', 'notes'])],
  [
    'SSH key',
    sshKeySchema,
    form(['label', 'publicKey', 'certificate', 'location', 'privateKey', 'passphrase', 'pin'], {
      kind: fc.constantFrom('KEY', 'CERTIFICATE')
    })
  ]
]

describe('every form', () => {
  it.each(FORMS)('%s never throws and never quotes what was typed in an error', async (_name, schema, input) => {
    await fc.assert(
      fc.property(input, (values) => {
        const read = schema.safeParse(values)

        for (const issue of read.error?.issues ?? []) expect(issue.message.toLowerCase()).not.toContain(MARK)
      }),
      { numRuns: 60 }
    )
  })
})

const optional = (values: fc.Arbitrary<string>) => fc.oneof(fc.constant(''), values)
const wholeOrJunk = fc.oneof(fc.integer({ min: -1, max: 70_000 }).map(String), fc.constantFrom('', ' ', '1e3'))
const hostOrJunk = optional(fc.oneof(fc.ipV4(), fc.ipV6(), fc.constantFrom('LOCALHOST', 'db1', 'a b')))

describe('what a form accepts', () => {
  it('of a service is whole: a billing group of three or none, a server for a host, a host for a port on a server', async () => {
    const input = fc.record({
      name: fc.constant('web'),
      idServer: optional(fc.constant('server-1')),
      host: hostOrJunk,
      port: wholeOrJunk,
      notes: fc.constant(''),
      invoiced: fc.boolean(),
      price: fc.oneof(fc.constantFrom('', '10', '1.50'), typed),
      invoiceFrequency: frequency,
      paymentTermsDays: wholeOrJunk
    })

    await fc.assert(
      fc.property(input, (values) => {
        const read = serviceSchema.safeParse(values)

        if (!read.success) return

        const { host, idServer, port, priceCents, invoiceFrequency, paymentTermsDays } = read.data

        if (host !== null) {
          expect(idServer).not.toBeNull()
          expect(normalizeServiceHost(host)).toBe(host)
        }
        if (idServer !== null && port !== null) expect(host).not.toBeNull()
        if (port !== null) expect(port >= 1 && port <= 65_535 && Number.isInteger(port)).toBe(true)
        expect(new Set([priceCents, invoiceFrequency, paymentTermsDays].map((value) => value === null)).size).toBe(1)
        expect(priceCents === null).toBe(!values.invoiced)
      }),
      { numRuns: 300 }
    )
  })

  it('of an instance fits its engine, and keeps only what its layout has', async () => {
    const input = fc.record({
      engine: fc.constantFrom(...ENGINES),
      name: fc.constant('main'),
      version: fc.constant(''),
      topology: fc.constantFrom(...TOPOLOGIES),
      replicaSetName: optional(fc.constant(' rs0 ')),
      environments: fc.constant(['TESTING' as const]),
      tls: fc.boolean(),
      srvHost: optional(fc.constantFrom('db.example.com', 'a b')),
      params: fc.array(
        fc.record({
          key: fc.constantFrom('a', 'b', 'db'),
          type: fc.constant('text' as const),
          value: fc.string({ unit: 'binary', maxLength: 3000 })
        }),
        { maxLength: 3 }
      ),
      notes: fc.constant(''),
      nodes: fc.constant([{ idDatacenter: 'dc-1', idServer: 'srv-1', addresses: [{ host: 'db1', port: '5432' }], nodeRole: '' }])
    })

    await fc.assert(
      fc.property(input, (values) => {
        const read = instanceSchema.safeParse(values)

        if (!read.success) return

        const { engine, topology, replicaSetName, srvHost, params } = read.data

        expect(hasTopology(engine, topology)).toBe(true)
        if (nameFieldOf(engine, topology) === null) expect(replicaSetName).toBeNull()
        if (!hasSrvHost(engine)) expect(srvHost).toBeNull()
        expect(new TextEncoder().encode(JSON.stringify(params)).length).toBeLessThanOrEqual(PARAMS_MAX_BYTES)
        expect(Object.keys(params)).toHaveLength(values.params.length)
      }),
      { numRuns: 150 }
    )
  })

  it('of an SSH endpoint has no close sequence, pause or open time without a knock', async () => {
    const input = fc.record({
      host: fc.constantFrom('db1', '10.0.0.1'),
      port: wholeOrJunk,
      knockSequence: fc.oneof(
        fc.constant([]),
        rows(fc.record({ port: fc.constant('7000'), protocol: fc.constant('TCP' as const) }))
      ),
      knockCloseSequence: rows(fc.record({ port: fc.constant('7001'), protocol: fc.constant('UDP' as const) })),
      knockDelayMs: wholeOrJunk,
      knockOpenSeconds: wholeOrJunk,
      idJumpUser: fc.constant('')
    })

    await fc.assert(
      fc.property(input, (values) => {
        const read = endpointSchema.safeParse(values)

        if (!read.success || read.data.knockSequence.length > 0) return

        expect(read.data).toMatchObject({ knockCloseSequence: [], knockDelayMs: null, knockOpenSeconds: null })
      })
    )
  })

  it('of an account keeps the password exactly, and the fields of other engines null', async () => {
    await fc.assert(
      fc.property(fc.constantFrom(...ENGINES), fc.string({ unit: 'binary' }), (engine, password) => {
        const read = accountSchema(engine).parse({
          username: 'app',
          authDatabase: 'admin',
          hostPattern: '%',
          password,
          notes: ''
        })

        expect(read.password).toBe(password)
        expect(read.authDatabase).toBe(engine === 'MONGODB' ? 'admin' : null)
        expect(read.hostPattern).toBe(engine === 'MYSQL' ? '%' : null)
      })
    )
  })
})

describe('a secret field', () => {
  it('says remove, the new value, or nothing at all, and never an empty secret', async () => {
    await fc.assert(
      fc.property(fc.string({ unit: 'binary' }), fc.boolean(), (value, removing) => {
        const expected = removing ? { password: null } : value === '' ? {} : { password: value }

        expect(passwordVariables(value, removing)).toStrictEqual(expected)
        expect(secretVariables('password', value, removing)).toStrictEqual(expected)
      })
    )
  })
})

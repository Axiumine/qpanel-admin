import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { toAuditFilter } from '@/audit/filter'
import { clientToFormInput } from '@/clients/form'
import { clientSchema } from '@/clients/schemas'
import { normalizeDomainName } from '@/domains/dns'
import { ENVIRONMENTS } from '@/domains/environment'
import { domainToFormInput, serviceToFormInput } from '@/domains/form'
import { INVOICE_FREQUENCIES } from '@/domains/frequency'
import { PRICE_CENTS_MAX } from '@/domains/money'
import { domainSchema, serviceSchema } from '@/domains/schemas'
import { ENGINE_TOPOLOGIES, ENGINES, hasSrvHost, nameFieldOf } from '@/instances/engines'
import { instanceToFormInput } from '@/instances/form'
import { instanceSchemaFor } from '@/instances/schemas'
import { endpointToFormInput } from '@/ssh/form'
import type { SshEndpoint } from '@/ssh/outputs'
import { endpointSchema } from '@/ssh/schemas'

import { stubLocale } from '../helpers/locale'
import { domainName, hostName, ipv4, ipv6, port, trimmed, typedName } from './arbitraries'

/*
 * What is saved, put in its form and saved again untouched, is what was saved: opening a row and pressing Save changes nothing.
 */

/** The schema of a form whose pickers have listed no server. */
const instanceSchema = instanceSchemaFor(new Map())

/** Objects with the ordinary prototype, as a service's answer is: `toStrictEqual` compares prototypes. */
const plain = { noNullPrototype: true } as const

const orNull = <Value>(values: fc.Arbitrary<Value>) => fc.option(values, { nil: null })

const cents = fc.integer({ min: 0, max: PRICE_CENTS_MAX })
const frequency = fc.constantFrom(...INVOICE_FREQUENCIES)
const terms = fc.integer({ min: 0, max: 365 })
const localeTags = fc.constantFrom('en-GB', 'it-IT', 'de-CH', 'fr-FR', 'en-IN')

/** A name the form can save: whatever it makes of something typed, or a plain one. */
const savedName = fc.oneof(
  domainName,
  typedName.map((typed) => normalizeDomainName(`${typed}.example`)).filter((name) => name !== null)
)

describe('a saved row put back in its form and saved again', () => {
  it('keeps a domain, whatever readable form its name has', async () => {
    const domain = fc.record({
      name: savedName,
      unicodeName: typedName,
      idRegistrar: fc.constant('registrar-1'),
      idClient: fc.constant('client-1'),
      expiresOn: fc
        .date({ min: new Date('1000-01-01'), max: new Date('9999-12-31'), noInvalidDate: true })
        .map((date) => date.toISOString().slice(0, 10)),
      priceCents: cents,
      invoiceFrequency: frequency,
      paymentTermsDays: terms,
      autoRenew: fc.boolean(),
      notes: orNull(trimmed(20))
    })

    await fc.assert(
      fc.property(localeTags, domain, (locale, saved) => {
        stubLocale(locale)
        const { unicodeName: _shown, ...kept } = saved

        expect(domainSchema.parse(domainToFormInput(saved))).toStrictEqual(kept)
      }),
      { numRuns: 200 }
    )
  })

  it('keeps a service', async () => {
    const where = fc.oneof(
      // On no server: a port or not, no host.
      fc.record({ idServer: fc.constant(null), host: fc.constant(null), port: orNull(port) }),
      // On a server with an address.
      fc.record({
        idServer: fc.constant('server-1'),
        host: fc.oneof(fc.constant('localhost'), ipv4, ipv6),
        port: orNull(port)
      }),
      fc.record({ idServer: fc.constant('server-1'), host: fc.constant(null), port: fc.constant(null) })
    )
    const billing = fc.oneof(
      fc.record({ priceCents: cents, invoiceFrequency: frequency, paymentTermsDays: terms }),
      fc.constant({ priceCents: null, invoiceFrequency: null, paymentTermsDays: null })
    )

    const links = fc.record({
      url: orNull(fc.webUrl()),
      version: orNull(trimmed(100)),
      repositoryUrl: orNull(
        fc.oneof(
          fc.webUrl(),
          domainName.map((host) => `git@${host}:agency/site.git`)
        )
      )
    })

    await fc.assert(
      fc.property(
        localeTags,
        trimmed(100),
        orNull(trimmed(20)),
        where,
        links,
        billing,
        (locale, name, notes, at, link, invoice) => {
          stubLocale(locale)
          const saved = { name, notes, ...at, ...link, ...invoice }

          expect(serviceSchema.parse(serviceToFormInput(saved))).toStrictEqual(saved)
        }
      )
    )
  })

  it('keeps a database instance, its parameters and their types included', async () => {
    const params = fc.dictionary(
      fc.stringMatching(/^[A-Za-z][A-Za-z0-9_]{0,10}$/u),
      fc.oneof(fc.string({ maxLength: 20 }), fc.double({ noNaN: true, noDefaultInfinity: true }), fc.boolean()),
      { maxKeys: 5, noNullPrototype: true }
    )
    const address = fc.record({ customHost: orNull(hostName), customPort: orNull(port) }, plain)
    const node = fc.record(
      {
        idDatacenter: fc.constant('dc-1'),
        idServer: fc.constant('srv-1'),
        // The service keeps no address written twice.
        addresses: fc.uniqueArray(address, { maxLength: 3, selector: (entry) => JSON.stringify(entry) }),
        nodeRole: orNull(trimmed(100))
      },
      plain
    )
    const instance = fc.constantFrom(...ENGINES).chain((engine) =>
      fc.constantFrom(...ENGINE_TOPOLOGIES[engine]).chain((topology) =>
        fc.record({
          engine: fc.constant(engine),
          name: trimmed(100),
          version: orNull(trimmed(50)),
          topology: fc.constant(topology),
          replicaSetName: nameFieldOf(engine, topology) === null ? fc.constant(null) : orNull(trimmed(100)),
          environments: fc.subarray([...ENVIRONMENTS], { minLength: 1 }),
          tls: fc.boolean(),
          srvHost: hasSrvHost(engine) ? orNull(domainName) : fc.constant(null),
          params,
          notes: orNull(trimmed(20)),
          // A standalone instance has one node.
          nodes: fc.array(node, { minLength: 1, maxLength: topology === 'STANDALONE' ? 1 : 3 })
        })
      )
    )

    await fc.assert(
      fc.property(instance, (saved) => {
        const read = instanceSchema.parse(instanceToFormInput(saved))

        // A negative zero is written `0`, which JSON does not tell apart either.
        expect(JSON.stringify(read.params)).toBe(JSON.stringify(saved.params))
        // The datacenter is the server's: the form does not send it.
        const nodes = saved.nodes.map(({ idServer, addresses, nodeRole }) => ({
          idServer,
          addresses: addresses.map(({ customHost, customPort }) => ({ host: customHost, port: customPort })),
          nodeRole
        }))

        expect({ ...read, params: {} }).toStrictEqual({ ...saved, nodes, params: {} })
      })
    )
  })

  it('keeps an SSH endpoint', async () => {
    const knockPort = fc.record({ port, protocol: fc.constantFrom('TCP' as const, 'UDP' as const) }, plain)
    const knocking = fc.record({
      knockSequence: fc.array(knockPort, { minLength: 1, maxLength: 4 }),
      knockCloseSequence: fc.array(knockPort, { maxLength: 4 }),
      knockDelayMs: orNull(fc.integer({ min: 0, max: 60_000 })),
      knockOpenSeconds: orNull(fc.integer({ min: 1, max: 86_400 }))
    })
    const silent = fc.constant({ knockSequence: [], knockCloseSequence: [], knockDelayMs: null, knockOpenSeconds: null })

    await fc.assert(
      fc.property(hostName, port, orNull(trimmed(20)), fc.oneof(knocking, silent), (host, number, idJumpUser, knocks) => {
        const saved = { host, port: number, idJumpUser, ...knocks }

        expect(endpointSchema.parse(endpointToFormInput(saved as unknown as SshEndpoint))).toStrictEqual(saved)
      })
    )
  })

  it('keeps a client as the form first normalised it', async () => {
    const iban = fc.constantFrom('', 'it60 x054 2811 1010 0000 0123 456', 'GB82WEST12345698765432')
    const email = fc.oneof(
      fc.constant(''),
      fc.emailAddress().map((address) => ` ${address.toUpperCase()} `)
    )
    const country = fc.oneof(fc.constant(''), fc.stringMatching(/^ ?[A-Za-z]{2} ?$/u))
    const free = fc.string({ maxLength: 16 })
    const emails = ['email', 'pec', 'contactEmail', 'billingEmail']
    const countries = ['countryCode', 'billingCountryCode']
    const input = fc.record(
      Object.fromEntries(
        Object.keys(clientSchema.shape).map((name) => {
          if (name === 'legalName') return [name, trimmed(200)]
          if (name === 'iban') return [name, iban]
          if (emails.includes(name)) return [name, email]
          if (countries.includes(name)) return [name, country]

          return [name, free]
        })
      )
    )

    await fc.assert(
      fc.property(input, (typed) => {
        const first = clientSchema.safeParse(typed)

        if (!first.success) return

        expect(Object.values(first.data)).not.toContain('')
        expect(clientSchema.parse(clientToFormInput(first.data))).toStrictEqual(first.data)
      })
    )
  })
})

describe('the audit filter', () => {
  it('sends trimmed texts, null for a blank one, and is stable', async () => {
    const text = fc.oneof(fc.string(), fc.constantFrom('', '   ', ' admin\t'))
    const draft = fc.record({ actions: fc.array(fc.string()), entityType: text, entityId: text, from: text, to: text })

    await fc.assert(
      fc.property(draft, (typed) => {
        const filter = toAuditFilter(typed)

        expect(filter.actions).toEqual(typed.actions)
        for (const value of [filter.entityType, filter.entityId, filter.from, filter.to]) expect(value).not.toBe('')
        expect(filter.entityType ?? '').toBe(typed.entityType.trim())
        expect(
          toAuditFilter({
            actions: filter.actions!,
            entityType: filter.entityType ?? '',
            entityId: filter.entityId ?? '',
            from: filter.from ?? '',
            to: filter.to ?? ''
          })
        ).toStrictEqual(filter)
      })
    )
  })
})

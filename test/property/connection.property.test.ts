import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { type ConnectionSource, describeConnection } from '@/connection/describe'
import { connectionOutputs } from '@/connection/outputs'
import { ENGINE_TOPOLOGIES, ENGINES } from '@/instances/engines'

import { domainName, hostName, port, typedName } from './arbitraries'

/** A connection as the service could answer it, with hosts and names that are right or hostile. */
const source = (host: fc.Arbitrary<string>, name: fc.Arbitrary<string>, fewest = 0): fc.Arbitrary<ConnectionSource> =>
  fc.constantFrom(...ENGINES).chain((engine) =>
    fc.record({
      instance: fc.record({
        engine: fc.constant(engine),
        topology: fc.constantFrom(...ENGINE_TOPOLOGIES[engine]),
        replicaSetName: fc.option(name, { nil: null }),
        tls: fc.boolean(),
        srvHost: engine === 'MONGODB' ? fc.option(domainName, { nil: null }) : fc.constant(null),
        params: fc.constant({}),
        nodes: fc.array(
          fc.record({
            host,
            port,
            position: fc.nat(10),
            nodeRole: fc.constantFrom(null, 'mongos', 'sentinel', 'primary')
          }),
          { minLength: fewest, maxLength: 4 }
        )
      }),
      database: fc.option(name, { nil: null }),
      user: fc.record({
        username: name,
        hostPattern: fc.constant(null),
        authDatabase: fc.constant(null),
        roles: fc.constant([])
      }),
      secretId: fc.constant('secret-1')
    })
  )

const plainName = fc.stringMatching(/^[a-z][a-z0-9_]{0,10}$/u)

describe('connection outputs', () => {
  it('are null or a list with an id each, and never throw, whatever the service answers', async () => {
    await fc.assert(
      fc.property(source(fc.oneof(hostName, typedName), fc.oneof(plainName, fc.string({ unit: 'binary' }))), (answered) => {
        const description = describeConnection(answered)
        const outputs = connectionOutputs(description, null)

        // The nodes a client is pointed at are some of the instance's, and none only when it has none.
        expect(description.nodes.length).toBeLessThanOrEqual(answered.instance.nodes.length)
        expect(description.nodes.length === 0).toBe(answered.instance.nodes.length === 0)
        if (outputs === null) return

        expect(outputs.length).toBeGreaterThan(0)
        expect(new Set(outputs.map((output) => output.id)).size).toBe(outputs.length)
      }),
      { numRuns: 150 }
    )
  })

  it('are the same list masked and revealed, with the password only where one is said to be', async () => {
    const password = fc.stringMatching(/^[A-Za-z0-9]{8}$/u).map((text) => `Qzx9${text}`)

    await fc.assert(
      fc.property(source(hostName, plainName, 1), password, (answered, revealedWith) => {
        const description = describeConnection(answered)
        const masked = connectionOutputs(description, null)
        const revealed = connectionOutputs(description, revealedWith)

        expect(revealed?.map((output) => output.id)).toEqual(masked?.map((output) => output.id))
        for (const output of masked ?? []) expect(output.text).not.toContain(revealedWith)
        for (const output of revealed ?? []) {
          if (!output.secret) expect(output.text).not.toContain(revealedWith)
        }
      }),
      { numRuns: 100 }
    )
  })
})

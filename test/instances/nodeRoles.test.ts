import { describe, expect, it } from 'vitest'

import { ENGINE_TOPOLOGIES, ENGINES, TOPOLOGIES } from '@/instances/engines'
import { NODE_ROLES, nodeRoleOptions, nodeRolesOf, nodeRoleText } from '@/instances/nodeRoles'

const layouts = ENGINES.flatMap((engine) => ENGINE_TOPOLOGIES[engine].map((topology) => [engine, topology] as const))

const pairs = (roles: readonly { readonly value: string; readonly label: string }[]) =>
  roles.map((role) => [role.value, role.label])

describe('the roles of a node', () => {
  it.each([
    ['MONGODB', 'STANDALONE', []],
    [
      'MONGODB',
      'REPLICA_SET',
      [
        ['data', 'Data node'],
        ['arbiter', 'Arbiter'],
        ['hidden', 'Hidden member'],
        ['delayed', 'Delayed member']
      ]
    ],
    [
      'MONGODB',
      'SHARDED',
      [
        ['mongos', 'mongos router'],
        ['config', 'Config server'],
        ['shard', 'Shard member'],
        ['arbiter', 'Arbiter'],
        ['hidden', 'Hidden member'],
        ['delayed', 'Delayed member']
      ]
    ],
    ['POSTGRES', 'STANDALONE', []],
    [
      'POSTGRES',
      'REPLICA_SET',
      [
        ['primary', 'Primary'],
        ['replica', 'Standby'],
        ['proxy', 'Proxy']
      ]
    ],
    [
      'POSTGRES',
      'CLUSTER',
      [
        ['data', 'Data node'],
        ['witness', 'Witness'],
        ['proxy', 'Proxy']
      ]
    ],
    ['MYSQL', 'STANDALONE', []],
    [
      'MYSQL',
      'REPLICA_SET',
      [
        ['primary', 'Source'],
        ['replica', 'Replica'],
        ['router', 'Router']
      ]
    ],
    [
      'MYSQL',
      'CLUSTER',
      [
        ['data', 'Data node'],
        ['arbitrator', 'Arbitrator'],
        ['router', 'Router']
      ]
    ],
    ['REDIS', 'STANDALONE', []],
    [
      'REDIS',
      'REPLICA_SET',
      [
        ['master', 'Master'],
        ['replica', 'Replica']
      ]
    ],
    [
      'REDIS',
      'SENTINEL',
      [
        ['data', 'Data node'],
        ['sentinel', 'Sentinel']
      ]
    ],
    ['REDIS', 'CLUSTER', []],
    ['NEO4J', 'STANDALONE', []],
    [
      'NEO4J',
      'CLUSTER',
      [
        ['primary', 'Primary'],
        ['secondary', 'Secondary']
      ]
    ],
    ['QDRANT', 'STANDALONE', []],
    ['QDRANT', 'CLUSTER', []]
  ] as const)('are, for %s %s, exactly these', (engine, topology, expected) => {
    expect(pairs(nodeRolesOf(engine, topology))).toEqual(expected)
  })

  it('are listed only under a topology the engine has', () => {
    for (const engine of ENGINES) {
      expect(ENGINE_TOPOLOGIES[engine]).toEqual(expect.arrayContaining(Object.keys(NODE_ROLES[engine])))
    }
  })

  it.each(ENGINES)('are none for %s under a topology it lacks', (engine) => {
    const lacked = TOPOLOGIES.filter((topology) => !ENGINE_TOPOLOGIES[engine].includes(topology))

    expect(lacked.flatMap((topology) => nodeRolesOf(engine, topology))).toEqual([])
  })
})

describe('nodeRoleOptions', () => {
  it.each(layouts)('offers a node with no role to keep only the roles of %s %s', (engine, topology) => {
    expect(nodeRoleOptions(engine, topology, '')).toEqual(nodeRolesOf(engine, topology))
  })

  it('adds nothing for a role the layout has', () => {
    expect(nodeRoleOptions('REDIS', 'SENTINEL', 'sentinel')).toEqual(nodeRolesOf('REDIS', 'SENTINEL'))
  })

  it.each([
    ['MONGODB', 'REPLICA_SET', 'primary', 'primary'],
    ['MONGODB', 'REPLICA_SET', 'mongos', 'mongos router'],
    ['REDIS', 'SENTINEL', 'master', 'Master'],
    ['REDIS', 'CLUSTER', 'replica', 'Replica'],
    ['POSTGRES', 'CLUSTER', 'replica', 'Standby'],
    ['MYSQL', 'REPLICA_SET', 'read replica of the shop', 'read replica of the shop']
  ] as const)('adds, at the end, a kept %s %s role the layout lacks: %s', (engine, topology, kept, label) => {
    expect(nodeRoleOptions(engine, topology, kept)).toEqual([...nodeRolesOf(engine, topology), { value: kept, label }])
  })

  it('offers the kept role alone where the layout has no role at all', () => {
    expect(nodeRoleOptions('MYSQL', 'STANDALONE', 'primary')).toEqual([{ value: 'primary', label: 'Source' }])
  })

  it('leaves the list of the layout as it was', () => {
    nodeRoleOptions('REDIS', 'SENTINEL', 'custom')

    expect(nodeRolesOf('REDIS', 'SENTINEL')).toHaveLength(2)
  })
})

describe('nodeRoleText', () => {
  it.each([
    ['MONGODB', 'data', 'Data node'],
    ['MONGODB', 'shard', 'Shard member'],
    ['POSTGRES', 'primary', 'Primary'],
    ['POSTGRES', 'replica', 'Standby'],
    ['POSTGRES', 'witness', 'Witness'],
    ['MYSQL', 'primary', 'Source'],
    ['MYSQL', 'replica', 'Replica'],
    ['MYSQL', 'arbitrator', 'Arbitrator'],
    ['REDIS', 'master', 'Master'],
    ['REDIS', 'sentinel', 'Sentinel']
  ] as const)('reads a %s role %s as the label of that engine', (engine, role, label) => {
    expect(nodeRoleText(engine, role)).toBe(label)
  })

  it.each([
    ['MONGODB', 'primary'],
    ['REDIS', 'witness'],
    ['POSTGRES', 'a shard']
  ] as const)('reads a %s role the engine lacks as it is saved: %s', (engine, role) => {
    expect(nodeRoleText(engine, role)).toBe(role)
  })
})

import { describe, expect, it } from 'vitest'

import { ENGINES } from '@/instances/engines'
import { NODE_ROLES, nodeRoleOptions, nodeRoleText } from '@/instances/nodeRoles'

const pairs = (engine: keyof typeof NODE_ROLES) => NODE_ROLES[engine].map((role) => [role.value, role.label])

describe('the roles of a node', () => {
  it('are, for MongoDB, the fixed ones only: no primary and no secondary, which an election changes', () => {
    expect(pairs('MONGODB')).toEqual([
      ['data', 'Data node'],
      ['arbiter', 'Arbiter'],
      ['hidden', 'Hidden member'],
      ['delayed', 'Delayed member'],
      ['mongos', 'mongos router'],
      ['config', 'Config server'],
      ['shard', 'Shard member']
    ])
  })

  it('are listed for PostgreSQL, MySQL and Redis', () => {
    expect(pairs('POSTGRES')).toEqual([
      ['primary', 'Primary'],
      ['replica', 'Replica'],
      ['witness', 'Witness'],
      ['proxy', 'Proxy']
    ])
    expect(pairs('MYSQL')).toEqual([
      ['primary', 'Primary'],
      ['replica', 'Replica'],
      ['router', 'Router'],
      ['arbitrator', 'Arbitrator']
    ])
    expect(pairs('REDIS')).toEqual([
      ['master', 'Master'],
      ['replica', 'Replica'],
      ['sentinel', 'Sentinel']
    ])
  })
})

describe('nodeRoleOptions', () => {
  it.each(ENGINES)('offers only the roles of %s to a node with no role', (engine) => {
    expect(nodeRoleOptions(engine, '')).toEqual(NODE_ROLES[engine])
  })

  it('adds nothing for a role the engine has', () => {
    expect(nodeRoleOptions('REDIS', 'sentinel')).toEqual(NODE_ROLES.REDIS)
  })

  it.each([
    ['MONGODB', 'primary'],
    ['MONGODB', 'secondary'],
    ['REDIS', 'primary'],
    ['POSTGRES', 'Primary'],
    ['MYSQL', 'read replica of the shop']
  ] as const)('adds, at the end and as itself, a saved %s role the engine lacks: %s', (engine, saved) => {
    expect(nodeRoleOptions(engine, saved)).toEqual([...NODE_ROLES[engine], { value: saved, label: saved }])
  })

  it('leaves the list of the engine as it was', () => {
    nodeRoleOptions('REDIS', 'custom')

    expect(NODE_ROLES.REDIS).toHaveLength(3)
  })
})

describe('nodeRoleText', () => {
  it.each([
    ['MONGODB', 'data', 'Data node'],
    ['POSTGRES', 'witness', 'Witness'],
    ['MYSQL', 'arbitrator', 'Arbitrator'],
    ['REDIS', 'master', 'Master']
  ] as const)('reads a %s role %s as its label', (engine, role, label) => {
    expect(nodeRoleText(engine, role)).toBe(label)
  })

  it.each([
    ['MONGODB', 'primary'],
    ['REDIS', 'data'],
    ['POSTGRES', 'a shard']
  ] as const)('reads a %s role the engine lacks as it is saved: %s', (engine, role) => {
    expect(nodeRoleText(engine, role)).toBe(role)
  })
})

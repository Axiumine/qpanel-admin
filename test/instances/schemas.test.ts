import type { ServerAddresses } from '@axiumine/qpanel-common/connection/defaults'
import { describe, expect, it } from 'vitest'

import { PORT_MAX } from '@/domains/schemas'
import {
  DEFAULT_ENGINE,
  defaultParamValue,
  EMPTY_INSTANCE,
  EMPTY_NODE,
  EMPTY_PARAM,
  instanceSavedServers,
  instanceToFormInput,
  paramsToRows,
  savedServerOf
} from '@/instances/form'
import {
  ADDRESSES_MAX,
  INSTANCE_NAME_MAX,
  INSTANCE_VERSION_MAX,
  instanceSchemaFor,
  NODE_ROLE_MAX,
  NODES_MAX,
  PARAMS_MAX_BYTES,
  REPLICA_SET_NAME_MAX,
  SERVER_HAS_NO_ADDRESS,
  STANDALONE_ONE_NODE
} from '@/instances/schemas'

const NODE = { idDatacenter: 'dc-1', idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: '5432' }], nodeRole: '' }

/** `NODE` as the service takes it: no datacenter, which the server says. */
const WRITTEN = { idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: 5432 }], nodeRole: null }

/** The schema of a form whose pickers have listed no server. */
const instanceSchema = instanceSchemaFor(new Map())

const VALID = { ...EMPTY_INSTANCE, name: 'Main database', environments: ['PRODUCTION'], nodes: [NODE] }

const instance = (overrides: Record<string, unknown> = {}) => instanceSchema.safeParse({ ...VALID, ...overrides })

/** A form of one node: `host` and `port` are those of its only address. */
const node = ({ host = 'db1.example.test', port = '5432', ...overrides }: Record<string, unknown> = {}) =>
  instance({ nodes: [{ ...NODE, addresses: [{ host, port }], ...overrides }] })

/** Each issue as `[path, message]`, the path joined with dots. */
const issuesOf = (result: { error?: { issues: readonly { path: readonly PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path.map(String).join('.'), issue.message])

describe('a standalone instance', () => {
  it.each(['MONGODB', 'POSTGRES', 'MYSQL', 'REDIS'])('has one node, for %s too', (engine) => {
    expect(instance({ engine }).success).toBe(true)
    expect(issuesOf(instance({ engine, nodes: [NODE, NODE] }))).toEqual([['nodes', STANDALONE_ONE_NODE]])
    expect(instance({ engine, topology: 'REPLICA_SET', nodes: [NODE, NODE] }).success).toBe(true)
  })

  it('is told what to do about the nodes past the first', () => {
    expect(STANDALONE_ONE_NODE).toBe('A standalone instance has one node: remove the extra ones, or choose another topology.')
  })
})

describe('a node on a server with no IP address', () => {
  const NONE: ServerAddresses = { privateIpv4: [], privateIpv6: [], publicIpv4: [], publicIpv6: [], floatingIps: [] }
  const SENTENCE = 'This server has no IP address: write one.'
  const written = (host: string, port = '') => ({ host, port })

  /** A form of one node on `srv-1`, whose picker has listed it with `lists`. */
  const onServer = (addresses: readonly { host: string; port: string }[], lists: Partial<ServerAddresses> = {}) =>
    instanceSchemaFor(new Map([['srv-1', { ...NONE, ...lists }]])).safeParse({ ...VALID, nodes: [{ ...NODE, addresses }] })

  it('refuses a blank IP, whatever the port, on the IP of that row', () => {
    expect(SERVER_HAS_NO_ADDRESS).toBe(SENTENCE)
    expect(issuesOf(onServer([written(' ', '5432')]))).toEqual([['nodes.0.addresses.0.host', SENTENCE]])
  })

  it('refuses each blank IP and no written one, before it says an address is listed twice', () => {
    expect(issuesOf(onServer([written(''), written('db1.example.test'), written('')]))).toEqual([
      ['nodes.0.addresses.0.host', SENTENCE],
      ['nodes.0.addresses.2.host', SENTENCE],
      ['nodes.0.addresses.2.host', 'This address is listed twice.']
    ])
  })

  it('takes the node when every IP is written', () => {
    expect(onServer([written('db1.example.test'), written('10.0.0.9')]).success).toBe(true)
  })

  it('takes a blank IP when the server has an address', () => {
    expect(onServer([written('')], { floatingIps: ['192.0.2.7'] }).success).toBe(true)
  })

  it('refuses a blank IP when all the server has is a network, which nothing connects to', () => {
    expect(issuesOf(onServer([written('')], { publicIpv6: ['2001:db8::/64'] }))).toEqual([
      ['nodes.0.addresses.0.host', SENTENCE]
    ])
  })

  it('leaves to the service a server no picker has listed', () => {
    expect(instance({ nodes: [{ ...NODE, addresses: [written('')] }] }).success).toBe(true)
  })

  it('reads the servers at each check, not when the schema is made', () => {
    const servers = new Map<string, ServerAddresses>()
    const schema = instanceSchemaFor(servers)
    const form = { ...VALID, nodes: [{ ...NODE, addresses: [written('')] }] }

    expect(schema.safeParse(form).success).toBe(true)
    servers.set('srv-1', NONE)
    expect(schema.safeParse(form).success).toBe(false)
  })
})

describe('instanceSchema', () => {
  it('turns a form into what createDbInstance takes', () => {
    expect(
      instance({
        engine: 'MONGODB',
        name: '  Main  ',
        version: ' 8.0 ',
        topology: 'REPLICA_SET',
        replicaSetName: ' rs0 ',
        environments: ['STAGING', 'PRODUCTION'],
        tls: true,
        srvHost: ' Cluster0.Example.test. ',
        params: [
          { key: 'retryWrites', type: 'boolean', value: 'true' },
          { key: 'maxPool', type: 'number', value: ' 20 ' },
          { key: 'appName', type: 'text', value: ' keep spaces ' }
        ],
        notes: ' note ',
        nodes: [{ ...NODE, addresses: [{ host: ' DB1.Example.test ', port: ' 27017 ' }], nodeRole: ' primary ' }]
      }).data
    ).toEqual({
      engine: 'MONGODB',
      name: 'Main',
      version: '8.0',
      topology: 'REPLICA_SET',
      replicaSetName: 'rs0',
      environments: ['STAGING', 'PRODUCTION'],
      tls: true,
      srvHost: 'cluster0.example.test',
      params: { retryWrites: true, maxPool: 20, appName: ' keep spaces ' },
      notes: 'note',
      nodes: [{ idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: 27_017 }], nodeRole: 'primary' }]
    })
  })

  it('reads a form with one environment and the rest blank: version, SRV host, notes, role and replica set name are null', () => {
    expect(instance().data).toEqual({
      engine: DEFAULT_ENGINE,
      name: 'Main database',
      version: null,
      topology: 'STANDALONE',
      replicaSetName: null,
      environments: ['PRODUCTION'],
      tls: false,
      srvHost: null,
      params: {},
      notes: null,
      nodes: [WRITTEN]
    })
  })

  describe('the name', () => {
    it('is needed', () => {
      expect(issuesOf(instance({ name: '   ' }))).toEqual([['name', 'Enter the instance name.']])
    })

    it('takes 100 characters after the trim and refuses 101', () => {
      expect(instance({ name: ` ${'n'.repeat(INSTANCE_NAME_MAX)} ` }).success).toBe(true)
      expect(issuesOf(instance({ name: 'n'.repeat(INSTANCE_NAME_MAX + 1) }))).toEqual([
        ['name', 'The name is at most 100 characters.']
      ])
    })
  })

  it('takes a version of 50 characters and refuses 51', () => {
    expect(instance({ version: 'v'.repeat(INSTANCE_VERSION_MAX) }).success).toBe(true)
    expect(issuesOf(instance({ version: 'v'.repeat(INSTANCE_VERSION_MAX + 1) }))).toEqual([
      ['version', 'Use at most 50 characters.']
    ])
  })

  it('takes notes of 10000 characters and refuses 10001', () => {
    expect(instance({ notes: 'x'.repeat(10_000) }).success).toBe(true)
    expect(issuesOf(instance({ notes: 'x'.repeat(10_001) }))).toEqual([['notes', 'Use at most 10000 characters.']])
  })

  it('refuses an engine, a topology and an environment that are not in the lists', () => {
    expect(instance({ engine: 'ORACLE' }).success).toBe(false)
    expect(instance({ topology: 'RING' }).success).toBe(false)
    expect(instance({ environments: ['QA'] }).success).toBe(false)
    expect(instance({ environments: ['PRODUCTION', ''] }).success).toBe(false)
  })

  describe('the environments', () => {
    it('are at least one', () => {
      expect(issuesOf(instance({ environments: [] }))).toEqual([['environments', 'Choose at least one environment.']])
    })

    it.each([
      [1, ['TESTING']],
      [2, ['DEVELOPMENT', 'PRODUCTION']],
      [4, ['DEVELOPMENT', 'TESTING', 'STAGING', 'PRODUCTION']]
    ])('may be %i, kept as given', (_count, environments) => {
      expect(instance({ environments }).data?.environments).toEqual(environments)
    })
  })

  describe('the topology', () => {
    it.each([
      ['MONGODB', 'SHARDED'],
      ['REDIS', 'SENTINEL'],
      ['POSTGRES', 'CLUSTER'],
      ['MYSQL', 'REPLICA_SET']
    ])('is accepted when %s has %s', (engine, topology) => {
      expect(instance({ engine, topology }).success).toBe(true)
    })

    it.each([
      ['MONGODB', 'CLUSTER', 'MongoDB has no such topology.'],
      ['REDIS', 'SHARDED', 'Redis has no such topology.'],
      ['POSTGRES', 'SENTINEL', 'PostgreSQL has no such topology.'],
      ['MYSQL', 'SHARDED', 'MySQL has no such topology.']
    ])('is refused beside the field when %s lacks %s', (engine, topology, message) => {
      expect(issuesOf(instance({ engine, topology }))).toEqual([['topology', message]])
    })
  })

  describe('the replica set or master name', () => {
    it.each([
      ['MONGODB', 'REPLICA_SET'],
      ['REDIS', 'SENTINEL']
    ])('is kept, trimmed, for %s %s', (engine, topology) => {
      expect(instance({ engine, topology, replicaSetName: ' rs0 ' }).data?.replicaSetName).toBe('rs0')
    })

    it.each([
      ['MONGODB', 'STANDALONE'],
      ['MONGODB', 'SHARDED'],
      ['REDIS', 'STANDALONE'],
      ['REDIS', 'REPLICA_SET'],
      ['REDIS', 'CLUSTER'],
      ['POSTGRES', 'REPLICA_SET'],
      ['MYSQL', 'REPLICA_SET']
    ])('is null for %s %s, whatever a hidden field holds', (engine, topology) => {
      expect(instance({ engine, topology, replicaSetName: 'rs0' }).data?.replicaSetName).toBeNull()
    })

    it.each([
      ['MONGODB', 'REPLICA_SET'],
      ['REDIS', 'SENTINEL']
    ])('is null when %s %s has none', (engine, topology) => {
      expect(instance({ engine, topology, replicaSetName: '  ' }).data?.replicaSetName).toBeNull()
    })

    it('takes 100 characters as a Sentinel master name and refuses 101', () => {
      const form = { engine: 'REDIS', topology: 'SENTINEL' }

      expect(instance({ ...form, replicaSetName: 'm'.repeat(REPLICA_SET_NAME_MAX) }).success).toBe(true)
      expect(issuesOf(instance({ ...form, replicaSetName: 'm'.repeat(REPLICA_SET_NAME_MAX + 1) }))).toEqual([
        ['replicaSetName', 'The master name is at most 100 characters.']
      ])
    })

    it('takes 100 characters on a MongoDB replica set and refuses 101', () => {
      const form = { engine: 'MONGODB', topology: 'REPLICA_SET' }

      expect(instance({ ...form, replicaSetName: 'r'.repeat(REPLICA_SET_NAME_MAX) }).success).toBe(true)
      expect(issuesOf(instance({ ...form, replicaSetName: 'r'.repeat(REPLICA_SET_NAME_MAX + 1) }))).toEqual([
        ['replicaSetName', 'The replica set name is at most 100 characters.']
      ])
    })

    it('is not judged where it is not kept: a hidden field with a long text is no error', () => {
      expect(instance({ engine: 'POSTGRES', replicaSetName: 'r'.repeat(REPLICA_SET_NAME_MAX + 1) }).success).toBe(true)
    })
  })

  describe('the SRV host', () => {
    it('is written as the service writes a host', () => {
      expect(instance({ engine: 'MONGODB', srvHost: 'Cluster0.Example.TEST' }).data?.srvHost).toBe('cluster0.example.test')
    })

    it.each(['cluster0:27017', 'mongodb+srv://cluster0', 'a b', '-bad'])('refuses %j beside the field', (srvHost) => {
      expect(issuesOf(instance({ engine: 'MONGODB', srvHost }))).toEqual([
        ['srvHost', 'Enter a host name or an IP address, with no port or scheme.']
      ])
    })

    it.each(['REDIS', 'POSTGRES', 'MYSQL'])(
      'is null for %s, whatever a hidden field holds, and is not judged there',
      (engine) => {
        expect(instance({ engine, srvHost: 'cluster0.example.test' }).data?.srvHost).toBeNull()
        expect(instance({ engine, srvHost: 'cluster0:27017' }).data?.srvHost).toBeNull()
      }
    )
  })

  describe('the parameters', () => {
    it('are a flat object, in the order of the rows', () => {
      expect(
        instance({
          params: [
            { key: 'b', type: 'text', value: 'x' },
            { key: 'a', type: 'number', value: '1.5' }
          ]
        }).data?.params
      ).toEqual({ b: 'x', a: 1.5 })
    })

    it.each([
      ['a text as typed', { key: 'k', type: 'text', value: '  as typed  ' }, '  as typed  '],
      ['an empty text', { key: 'k', type: 'text', value: '' }, ''],
      ['a boolean true', { key: 'k', type: 'boolean', value: 'true' }, true],
      ['a boolean false', { key: 'k', type: 'boolean', value: 'false' }, false],
      ['a boolean that is anything else, false', { key: 'k', type: 'boolean', value: 'yes' }, false],
      ['a number', { key: 'k', type: 'number', value: '42' }, 42],
      ['a negative number', { key: 'k', type: 'number', value: '-3' }, -3],
      ['a number with a fraction', { key: 'k', type: 'number', value: '0.25' }, 0.25],
      ['a number with spaces round it', { key: 'k', type: 'number', value: '  7  ' }, 7],
      ['zero', { key: 'k', type: 'number', value: '0' }, 0]
    ])('read %s', (_label, row, value) => {
      expect(instance({ params: [row] }).data?.params).toEqual({ k: value })
    })

    it.each([
      ['a blank', ''],
      ['spaces only', '   '],
      ['text', 'abc'],
      ['a number followed by text', '12px'],
      ['infinity', 'Infinity'],
      ['a value too large to be a number', `1${'0'.repeat(400)}`]
    ])('refuse %s as a number, beside the value', (_label, value) => {
      expect(issuesOf(instance({ params: [{ key: 'k', type: 'number', value }] }))).toEqual([
        ['params.0.value', 'Enter a number.']
      ])
    })

    it.each(['a', 'Z', 'a1', 'a_b', 'A_1_b', `a${'b'.repeat(63)}`])('accept the key %j', (key) => {
      expect(instance({ params: [{ key, type: 'text', value: '' }] }).success).toBe(true)
    })

    it.each([
      ['empty', ''],
      ['spaces only', '   '],
      ['starting with a digit', '1a'],
      ['starting with an underscore', '_a'],
      ['with a hyphen', 'a-b'],
      ['with a dot', 'a.b'],
      ['with a space inside', 'a b'],
      ['with a letter that is not ASCII', 'abé'],
      ['64 characters after the first', `a${'b'.repeat(64)}`],
      ['with a line break inside', 'ab\nc']
    ])('refuse a key %s, beside the key', (_label, key) => {
      expect(issuesOf(instance({ params: [{ key, type: 'text', value: '' }] }))).toEqual([
        ['params.0.key', 'A key starts with a letter and has up to 64 letters, digits or underscores.']
      ])
    })

    it('trim a key before judging it', () => {
      expect(instance({ params: [{ key: '  a  ', type: 'text', value: '' }] }).data?.params).toEqual({ a: '' })
    })

    it('refuse a key used twice, beside the second', () => {
      expect(
        issuesOf(
          instance({
            params: [
              { key: 'a', type: 'text', value: '1' },
              { key: 'b', type: 'text', value: '2' },
              { key: 'a', type: 'number', value: '3' }
            ]
          })
        )
      ).toEqual([['params.2.key', 'This key is used twice.']])
    })

    it('treat keys that differ only in case as two keys', () => {
      expect(
        instance({
          params: [
            { key: 'a', type: 'text', value: '1' },
            { key: 'A', type: 'text', value: '2' }
          ]
        }).success
      ).toBe(true)
    })

    it('take JSON of exactly 4096 bytes and refuse 4097', () => {
      // {"k":"…"} is 8 bytes without the value.
      const room = PARAMS_MAX_BYTES - 8

      expect(instance({ params: [{ key: 'k', type: 'text', value: 'x'.repeat(room) }] }).success).toBe(true)
      expect(issuesOf(instance({ params: [{ key: 'k', type: 'text', value: 'x'.repeat(room + 1) }] }))).toEqual([
        ['params', 'The parameters are at most 4096 bytes as JSON.']
      ])
    })

    it('count bytes and not characters', () => {
      const room = PARAMS_MAX_BYTES - 8

      // 'é' is two bytes: half the room in characters is all of it in bytes.
      expect(instance({ params: [{ key: 'k', type: 'text', value: 'é'.repeat(room / 2) }] }).success).toBe(true)
      expect(issuesOf(instance({ params: [{ key: 'k', type: 'text', value: 'é'.repeat(room / 2 + 1) }] }))).toEqual([
        ['params', 'The parameters are at most 4096 bytes as JSON.']
      ])
    })
  })

  describe('the nodes', () => {
    it('are at least one', () => {
      expect(issuesOf(instance({ nodes: [] }))).toEqual([['nodes', 'Add at least one node.']])
    })

    it('are at most 50', () => {
      expect(instance({ topology: 'REPLICA_SET', nodes: Array.from({ length: NODES_MAX }, () => NODE) }).success).toBe(true)
      expect(issuesOf(instance({ topology: 'REPLICA_SET', nodes: Array.from({ length: NODES_MAX + 1 }, () => NODE) }))).toEqual([
        ['nodes', 'An instance has at most 50 nodes.']
      ])
    })

    it('need a datacenter', () => {
      expect(issuesOf(node({ idDatacenter: '' }))).toEqual([['nodes.0.idDatacenter', 'Choose the datacenter.']])
    })

    it('need a server', () => {
      expect(issuesOf(node({ idServer: '' }))).toEqual([['nodes.0.idServer', 'Choose the server.']])
    })

    it('read a blank host and a blank port as none, and take a node with no address at all', () => {
      expect(node({ host: '   ', port: ' ' }).data?.nodes[0]?.addresses).toEqual([{ host: null, port: null }])
      expect(instance({ nodes: [{ ...NODE, addresses: [] }] }).data?.nodes[0]?.addresses).toEqual([])
    })

    it('have at most 32 addresses', () => {
      const ports = (count: number) => Array.from({ length: count }, (_, index) => ({ host: '', port: String(index + 1) }))

      expect(ADDRESSES_MAX).toBe(32)
      expect(node({ addresses: ports(32) }).success).toBe(true)
      expect(issuesOf(node({ addresses: ports(33) }))).toEqual([['nodes.0.addresses', 'A node has at most 32 addresses.']])
    })

    it('refuse an address written twice, beside the second one', () => {
      const twice = [
        { host: 'db1', port: '' },
        { host: 'db1', port: '5433' },
        { host: ' DB1 ', port: ' ' }
      ]

      expect(issuesOf(node({ addresses: twice }))).toEqual([['nodes.0.addresses.2.host', 'This address is listed twice.']])
    })

    it.each(['db1:5432', 'http://db1', 'db 1', 'db1/x', '[::1]'])('refuse the host %j', (host) => {
      expect(issuesOf(node({ host }))).toEqual([
        ['nodes.0.addresses.0.host', 'Enter a host name or an IP address, with no port or scheme.']
      ])
    })

    it.each([
      ['a name in upper case', 'DB1.Example.TEST', 'db1.example.test'],
      ['a final dot', 'db1.example.test.', 'db1.example.test'],
      ['an IPv4 address', '192.0.2.20', '192.0.2.20'],
      ['an IPv6 address', '2001:DB8::1', '2001:db8::1']
    ])('write %s as the service does', (_label, host, written) => {
      expect(node({ host }).data?.nodes[0]?.addresses[0]?.host).toBe(written)
    })

    it.each([
      ['1', 1],
      ['5432', 5432],
      [String(PORT_MAX), PORT_MAX]
    ])('take the port %s', (port, value) => {
      expect(node({ port }).data?.nodes[0]?.addresses[0]?.port).toBe(value)
    })

    it.each(['0', '-1', String(PORT_MAX + 1), '1.5', 'abc', '5432x', '1e3', '0x10'])('refuse the port %j', (port) => {
      expect(issuesOf(node({ port }))).toEqual([['nodes.0.addresses.0.port', 'Enter a port from 1 to 65535.']])
    })

    it('take a role of 100 characters and refuse 101', () => {
      expect(node({ nodeRole: 'r'.repeat(NODE_ROLE_MAX) }).success).toBe(true)
      expect(issuesOf(node({ nodeRole: 'r'.repeat(NODE_ROLE_MAX + 1) }))).toEqual([
        ['nodes.0.nodeRole', 'Use at most 100 characters.']
      ])
    })

    it('name the row that is wrong', () => {
      const wrong = { ...NODE, addresses: [{ host: '', port: '0' }] }

      expect(issuesOf(instance({ topology: 'REPLICA_SET', nodes: [NODE, wrong, NODE] }))).toEqual([
        ['nodes.1.addresses.0.port', 'Enter a port from 1 to 65535.']
      ])
    })
  })

  it('judges the rules between fields only once every field is fine on its own', () => {
    // The row's port is wrong, so the cross-field rules (topology) do not run: the form shows one stage at a time.
    const wrong = { ...NODE, addresses: [{ host: '', port: '0' }] }

    expect(issuesOf(instance({ engine: 'REDIS', topology: 'SHARDED', nodes: [wrong] }))).toEqual([
      ['nodes.0.addresses.0.port', 'Enter a port from 1 to 65535.']
    ])
  })
})

describe('the issues the rules raise', () => {
  const codesOf = (result: { error?: { issues: readonly { code: string }[] } }) =>
    result.error?.issues.map((issue) => issue.code)

  it.each([
    ['a number that is not one', { params: [{ key: 'k', type: 'number', value: 'x' }] }],
    ['a topology the engine lacks', { engine: 'MONGODB', topology: 'CLUSTER' }],
    ['a replica set name that is too long', { engine: 'MONGODB', topology: 'REPLICA_SET', replicaSetName: 'r'.repeat(101) }],
    ['an SRV host that is not a host', { engine: 'MONGODB', srvHost: 'cluster0:27017' }],
    [
      'a key used twice',
      {
        params: [
          { key: 'k', type: 'text', value: '' },
          { key: 'k', type: 'text', value: '' }
        ]
      }
    ],
    ['parameters over 4096 bytes', { params: [{ key: 'k', type: 'text', value: 'x'.repeat(4096) }] }],
    ['a standalone instance with two nodes', { nodes: [NODE, NODE] }]
  ])('are custom issues for %s', (_label, overrides) => {
    expect(codesOf(instance(overrides))).toEqual(['custom'])
  })

  it('are custom issues for a blank IP of a server with no address', () => {
    const none = { privateIpv4: [], privateIpv6: [], publicIpv4: [], publicIpv6: [], floatingIps: [] }
    const schema = instanceSchemaFor(new Map([['srv-1', none]]))
    const nodes = [{ ...NODE, addresses: [{ host: '', port: '' }] }]

    expect(codesOf(schema.safeParse({ ...VALID, nodes }))).toEqual(['custom'])
  })

  it('are custom issues for an address listed twice', () => {
    const address = { host: 'db1.example.test', port: '27017' }
    const nodes = [{ idDatacenter: 'dc-1', idServer: 'srv-1', addresses: [address, address], nodeRole: '' }]

    expect(codesOf(instance({ nodes }))).toEqual(['custom'])
  })
})

describe('the instance form values', () => {
  it('starts with PostgreSQL, a standalone, no environment chosen, without TLS and with one empty node', () => {
    expect(DEFAULT_ENGINE).toBe('POSTGRES')
    expect(EMPTY_NODE).toEqual({ idDatacenter: '', idServer: '', addresses: [{ host: '', port: '' }], nodeRole: '' })
    expect(EMPTY_PARAM).toEqual({ key: '', type: 'text', value: '' })
    expect(EMPTY_INSTANCE).toEqual({
      engine: 'POSTGRES',
      name: '',
      version: '',
      topology: 'STANDALONE',
      replicaSetName: '',
      environments: [],
      tls: false,
      srvHost: '',
      params: [],
      notes: '',
      nodes: [{ idDatacenter: '', idServer: '', addresses: [{ host: '', port: '' }], nodeRole: '' }]
    })
  })

  it('starts a boolean parameter on false and the other types empty', () => {
    expect(defaultParamValue('boolean')).toBe('false')
    expect(defaultParamValue('text')).toBe('')
    expect(defaultParamValue('number')).toBe('')
  })

  it('types the rows of a saved params object by what each value is, in order', () => {
    expect(paramsToRows({ z: 'text', a: 12, m: true, f: false, zero: 0, empty: '' })).toEqual([
      { key: 'z', type: 'text', value: 'text' },
      { key: 'a', type: 'number', value: '12' },
      { key: 'm', type: 'boolean', value: 'true' },
      { key: 'f', type: 'boolean', value: 'false' },
      { key: 'zero', type: 'number', value: '0' },
      { key: 'empty', type: 'text', value: '' }
    ])
    expect(paramsToRows({})).toEqual([])
  })

  const SAVED = {
    engine: 'MONGODB',
    name: 'Main',
    version: '8.0',
    topology: 'REPLICA_SET',
    replicaSetName: 'rs0',
    environments: ['STAGING', 'PRODUCTION'],
    tls: true,
    srvHost: 'cluster0.example.test',
    params: { retryWrites: true },
    notes: 'note',
    nodes: [
      {
        idDatacenter: 'dc-1',
        idServer: 'srv-1',
        addresses: [{ customHost: 'db1.example.test', customPort: 27_017 }],
        nodeRole: 'primary'
      }
    ]
  } as const

  it('puts a saved instance in the form, the port as text', () => {
    expect(instanceToFormInput(SAVED)).toEqual({
      engine: 'MONGODB',
      name: 'Main',
      version: '8.0',
      topology: 'REPLICA_SET',
      replicaSetName: 'rs0',
      environments: ['STAGING', 'PRODUCTION'],
      tls: true,
      srvHost: 'cluster0.example.test',
      params: [{ key: 'retryWrites', type: 'boolean', value: 'true' }],
      notes: 'note',
      nodes: [
        {
          idDatacenter: 'dc-1',
          idServer: 'srv-1',
          addresses: [{ host: 'db1.example.test', port: '27017' }],
          nodeRole: 'primary'
        }
      ]
    })
  })

  it('copies the saved environments, so that the form never edits the instance it read', () => {
    const input = instanceToFormInput(SAVED)

    expect(input.environments).toEqual(SAVED.environments)
    expect(input.environments).not.toBe(SAVED.environments)
  })

  it('puts a blank where a field is null', () => {
    expect(
      instanceToFormInput({
        ...SAVED,
        version: null,
        replicaSetName: null,
        srvHost: null,
        notes: null,
        nodes: [{ idDatacenter: 'dc-1', idServer: null, addresses: [{ customHost: null, customPort: null }], nodeRole: null }]
      })
    ).toMatchObject({
      version: '',
      replicaSetName: '',
      srvHost: '',
      notes: '',
      nodes: [{ idServer: '', addresses: [{ host: '', port: '' }], nodeRole: '' }]
    })
  })

  it('puts a blank where a field is absent', () => {
    const { version, replicaSetName, srvHost, notes, ...bare } = SAVED

    expect([version, replicaSetName, srvHost, notes]).toHaveLength(4)
    expect(instanceToFormInput({ ...bare, nodes: [{ idDatacenter: 'dc-1', addresses: [{}] }] })).toMatchObject({
      version: '',
      replicaSetName: '',
      srvHost: '',
      notes: '',
      nodes: [{ idServer: '', addresses: [{ host: '', port: '' }], nodeRole: '' }]
    })
  })

  it('round-trips through the schema', () => {
    expect(instanceSchema.safeParse(instanceToFormInput(SAVED)).data).toEqual({
      engine: 'MONGODB',
      name: 'Main',
      version: '8.0',
      topology: 'REPLICA_SET',
      replicaSetName: 'rs0',
      environments: ['STAGING', 'PRODUCTION'],
      tls: true,
      srvHost: 'cluster0.example.test',
      params: { retryWrites: true },
      notes: 'note',
      nodes: [{ idServer: 'srv-1', addresses: [{ host: 'db1.example.test', port: 27_017 }], nodeRole: 'primary' }]
    })
  })
})

describe('the saved servers of an instance', () => {
  it('are the ones its nodes name, each under its datacenter', () => {
    expect(instanceSavedServers([{ idDatacenter: 'dc-1', idServer: 'srv-1', serverName: 'web-1' }])).toEqual([
      { idDatacenter: 'dc-1', id: 'srv-1', label: 'web-1' }
    ])
  })

  it.each([
    ['no server at all', { idServer: null, serverName: null }],
    ['a server with no name', { idServer: 'srv-1', serverName: null }],
    ['a name with no server', { idServer: null, serverName: 'web-1' }]
  ])('leave out a node with %s', (_case, node) => {
    expect(instanceSavedServers([{ idDatacenter: 'dc-1', ...node }])).toEqual([])
  })
})

describe('the saved server of a node', () => {
  const server = (idDatacenter: string, id: string) => ({ idDatacenter, id, label: `${id} of ${idDatacenter}` })
  const saved = [server('dc-2', 'srv-1'), server('dc-1', 'srv-2'), server('dc-1', 'srv-1')]

  it('is the one with its id in its datacenter', () => {
    expect(savedServerOf(saved, 'dc-1', 'srv-1')).toEqual(server('dc-1', 'srv-1'))
  })

  it('is none for a server the saved nodes do not name there, or when nothing was saved', () => {
    expect(savedServerOf(saved, 'dc-2', 'srv-2')).toBeUndefined()
    expect(savedServerOf(undefined, 'dc-1', 'srv-1')).toBeUndefined()
  })
})

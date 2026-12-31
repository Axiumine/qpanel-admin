import { describe, expect, it } from 'vitest'

import {
  DATABASE_NAME_HINT,
  DATABASE_NAME_NUL,
  DATABASE_NAME_REQUIRED,
  databaseNameHint,
  databaseNameSchema,
  MONGODB_CHARACTERS_MESSAGE,
  MONGODB_LENGTH_MESSAGE,
  MYSQL_NAME_MESSAGE,
  nameProblem,
  newDatabaseInput,
  POSTGRES_NAME_MESSAGE,
  REDIS_CLUSTER_HINT,
  REDIS_CLUSTER_MESSAGE,
  REDIS_INDEX_MESSAGE,
  REDIS_INDEXES
} from '@/databases/schemas'
import type { EngineName, TopologyName } from '@/instances/engines'
import { ENGINE_TOPOLOGIES, ENGINES } from '@/instances/engines'

const parse = (engine: EngineName, name: string, topology: TopologyName = 'STANDALONE') =>
  databaseNameSchema({ engine, topology }).safeParse({ name })
const messageOf = (engine: EngineName, name: string) => parse(engine, name).error?.issues[0]?.message

describe('the name of a Neo4j database', () => {
  it.each([
    ['three characters', 'abc'],
    ['63 characters', `a${'b'.repeat(62)}`],
    ['digits, dots and dashes', 'shop-2.eu']
  ])('takes %s', (_label, name) => {
    expect(parse('NEO4J', name).data).toEqual({ name })
  })

  it('answers it in lower case, which is how it is stored', () => {
    expect(parse('NEO4J', ' Shop.EU ').data).toEqual({ name: 'shop.eu' })
  })

  it.each([
    ['two characters', 'ab'],
    ['64 characters', `a${'b'.repeat(63)}`],
    ['a digit first', '1ab'],
    ['an underscore', 'my_db'],
    ['a letter outside ASCII', 'caf\u00e9'],
    ['the Kelvin sign', '\u212aelvin']
  ])('refuses %s', (_label, name) => {
    expect(messageOf('NEO4J', name)).toBe('Use 3 to 63 characters: a letter, then letters, digits, . or -.')
  })

  it.each(['system', 'System2', 'SYSTEMlog'])('refuses %s, which Neo4j keeps for itself', (name) => {
    expect(messageOf('NEO4J', name)).toBe('Neo4j keeps the names that start with system for itself.')
  })

  it('takes a name that only contains system', () => {
    expect(parse('NEO4J', 'mysystem').success).toBe(true)
  })
})

describe('the name of a Qdrant collection', () => {
  it.each([
    ['one character', 'a'],
    ['a space', 'docs v2'],
    ['capitals, an underscore and a dot', 'Docs_2.eu'],
    ['255 characters', 'é'.repeat(255)]
  ])('takes %s', (_label, name) => {
    expect(parse('QDRANT', name).data).toEqual({ name })
  })

  it('refuses 256 characters', () => {
    expect(messageOf('QDRANT', 'a'.repeat(256))).toBe('The name is at most 255 characters.')
  })

  it.each(['a<b', 'a>b', 'a:b', 'a"b', 'a/b', 'a\\b', 'a|b', 'a?b', 'a*b', 'a\tb', 'a\u007fb', 'a\u0085b'])(
    'refuses %j',
    (name) => {
      expect(messageOf('QDRANT', name)).toBe('Do not use control characters or any of < > : " / \\ | ? *')
    }
  )
})

describe('the name of a database, whatever the engine', () => {
  // Neo4j's names start with a letter and have at least three characters, and Qdrant calls a database a collection.
  it.each(ENGINES)('trims it, and refuses a blank one with one sentence (%s)', (engine) => {
    const required = engine === 'QDRANT' ? 'Enter the collection name.' : DATABASE_NAME_REQUIRED
    const name = engine === 'NEO4J' ? 'shop' : '7'

    expect(messageOf(engine, '')).toBe(required)
    expect(messageOf(engine, '   ')).toBe(required)
    expect(parse(engine, '   ').error?.issues).toHaveLength(1)
    expect(parse(engine, ` ${name} `).data).toEqual({ name })
  })

  it.each(['MONGODB', 'POSTGRES', 'MYSQL'] as const)('refuses a NUL character (%s)', (engine) => {
    expect(messageOf(engine, 'a\u0000b')).toBe(DATABASE_NAME_NUL)
    expect(nameProblem({ engine, topology: 'STANDALONE' }, 'a\u0000b')).toBe(DATABASE_NAME_NUL)
  })

  it('has a hint for every engine', () => {
    expect(Object.keys(DATABASE_NAME_HINT).sort()).toEqual([...ENGINES].sort())
    expect(DATABASE_NAME_HINT).toEqual({
      MONGODB: 'Up to 63 bytes, with no space and none of / \\ . " $ * < > : | ?',
      REDIS: 'A database index from 0 to 15.',
      POSTGRES: 'Up to 63 bytes.',
      MYSQL: 'Up to 64 characters.',
      NEO4J: '3 to 63 letters, digits, . or -, starting with a letter and not with system. It is saved in lower case.',
      QDRANT: 'Up to 255 characters, with none of < > : " / \\ | ? * and no control character'
    })
  })
})

describe('the name of a PostgreSQL database', () => {
  it('is up to 63 bytes, counted in UTF-8, and a trimmed name counts without its spaces', () => {
    expect(parse('POSTGRES', 'a'.repeat(63)).success).toBe(true)
    expect(messageOf('POSTGRES', 'a'.repeat(64))).toBe(POSTGRES_NAME_MESSAGE)
    expect(parse('POSTGRES', ` ${'a'.repeat(63)} `).data).toEqual({ name: 'a'.repeat(63) })
    expect(parse('POSTGRES', 'é'.repeat(31)).success).toBe(true)
    expect(messageOf('POSTGRES', 'é'.repeat(32))).toBe(POSTGRES_NAME_MESSAGE)
    expect(POSTGRES_NAME_MESSAGE).toBe('The name is at most 63 bytes.')
  })

  it('takes any other character the service takes', () => {
    expect(parse('POSTGRES', 'my shop.v2-"x"/$').success).toBe(true)
  })
})

describe('the name of a MySQL database', () => {
  it('is up to 64 characters, and a character is not a byte', () => {
    expect(parse('MYSQL', 'a'.repeat(64)).success).toBe(true)
    expect(messageOf('MYSQL', 'a'.repeat(65))).toBe(MYSQL_NAME_MESSAGE)
    expect(parse('MYSQL', 'é'.repeat(64)).success).toBe(true)
    expect(messageOf('MYSQL', 'é'.repeat(65))).toBe(MYSQL_NAME_MESSAGE)
    expect(MYSQL_NAME_MESSAGE).toBe('The name is at most 64 characters.')
  })
})

describe('the name of a MongoDB database', () => {
  it('is up to 63 bytes', () => {
    expect(parse('MONGODB', 'a'.repeat(63)).success).toBe(true)
    expect(messageOf('MONGODB', 'a'.repeat(64))).toBe(MONGODB_LENGTH_MESSAGE)
    expect(parse('MONGODB', 'é'.repeat(31)).success).toBe(true)
    expect(messageOf('MONGODB', 'é'.repeat(32))).toBe(MONGODB_LENGTH_MESSAGE)
    expect(MONGODB_LENGTH_MESSAGE).toBe('The name is at most 63 bytes.')
  })

  it.each(['/', '\\', '.', ' ', '"', '$', '*', '<', '>', ':', '|', '?'])(
    'refuses the character %j in the middle of a name',
    (character) => {
      expect(messageOf('MONGODB', `a${character}b`)).toBe(MONGODB_CHARACTERS_MESSAGE)
    }
  )

  it.each(['/', '\\', '.', '"', '$', '*', '<', '>', ':', '|', '?'])(
    'refuses the character %j at either end of a name',
    (character) => {
      expect(messageOf('MONGODB', `${character}ab`)).toBe(MONGODB_CHARACTERS_MESSAGE)
      expect(messageOf('MONGODB', `ab${character}`)).toBe(MONGODB_CHARACTERS_MESSAGE)
    }
  )

  it('trims a space at either end, which is not in the name', () => {
    expect(parse('MONGODB', ' ab ').data).toEqual({ name: 'ab' })
  })

  it('takes the rest: letters, digits, underscore, dash and non-ASCII letters', () => {
    expect(parse('MONGODB', 'shop_2-é').success).toBe(true)
    expect(MONGODB_CHARACTERS_MESSAGE).toBe('Do not use spaces or any of / \\ . " $ * < > : | ?')
  })

  it('says the length before the characters when both are wrong', () => {
    expect(messageOf('MONGODB', `${'a'.repeat(64)}.`)).toBe(MONGODB_LENGTH_MESSAGE)
  })
})

describe('the name of a Redis database', () => {
  it('is an index from 0 to 15 written as text', () => {
    expect(REDIS_INDEXES).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15'])
    expect(parse('REDIS', '0').success).toBe(true)
    expect(parse('REDIS', '15').success).toBe(true)
    expect(parse('REDIS', ' 12 ').data).toEqual({ name: '12' })
  })

  it.each(['16', '115', '150', '01', '00', '-1', '+1', '1.5', '1e1', 'a', '1a', '0x1', '１'])('refuses %j', (name) => {
    expect(messageOf('REDIS', name)).toBe(REDIS_INDEX_MESSAGE)
  })

  it('says its sentence', () => {
    expect(REDIS_INDEX_MESSAGE).toBe('Use a database index from 0 to 15.')
  })
})

describe('the name of a database on a Redis Cluster', () => {
  const cluster = { engine: 'REDIS', topology: 'CLUSTER' } as const
  const message = (name: string) => parse('REDIS', name, 'CLUSTER').error?.issues[0]?.message

  it('is 0, trimmed', () => {
    expect(parse('REDIS', '0', 'CLUSTER').data).toEqual({ name: '0' })
    expect(parse('REDIS', ' 0 ', 'CLUSTER').data).toEqual({ name: '0' })
  })

  it.each(['1', '15', '16', '00', 'a'])('refuses %j, and says why', (name) => {
    expect(message(name)).toBe(REDIS_CLUSTER_MESSAGE)
  })

  it('refuses a blank name and a NUL character as everywhere', () => {
    expect(message(' ')).toBe(DATABASE_NAME_REQUIRED)
    expect(nameProblem(cluster, '0\u0000')).toBe(DATABASE_NAME_NUL)
  })

  it('starts a new database with it and says why under the field', () => {
    expect(newDatabaseInput(cluster)).toEqual({ name: '0' })
    expect(databaseNameHint(cluster)).toBe(REDIS_CLUSTER_HINT)
    expect(REDIS_CLUSTER_HINT).toBe('A Redis Cluster has database 0 only, so this is always 0.')
    expect(REDIS_CLUSTER_MESSAGE).toBe('Use 0: a Redis Cluster has database 0 only.')
  })

  it.each(ENGINE_TOPOLOGIES.REDIS.filter((topology) => topology !== 'CLUSTER'))(
    'is the one Redis layout with a single database: %s keeps 0 to 15',
    (topology) => {
      expect(parse('REDIS', '15', topology).success).toBe(true)
      expect(newDatabaseInput({ engine: 'REDIS', topology })).toEqual({})
      expect(databaseNameHint({ engine: 'REDIS', topology })).toBe(DATABASE_NAME_HINT.REDIS)
    }
  )

  it.each(['POSTGRES', 'MYSQL'] as const)("says nothing of another engine's cluster (%s)", (engine) => {
    expect(parse(engine, 'shop', 'CLUSTER').success).toBe(true)
    expect(newDatabaseInput({ engine, topology: 'CLUSTER' })).toEqual({})
    expect(databaseNameHint({ engine, topology: 'CLUSTER' })).toBe(DATABASE_NAME_HINT[engine])
  })
})

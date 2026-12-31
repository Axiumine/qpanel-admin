import { z } from 'zod'

import type { EngineName, TopologyName } from '@/instances/engines'

/**
 * The most an application database's name is, as the service holds it (its `APP_DATABASE_NAME_MAX`): PostgreSQL and MongoDB in UTF-8
 * bytes, MySQL, Neo4j (ASCII only) and Qdrant in characters.
 */
export const POSTGRES_NAME_MAX_BYTES = 63
export const MYSQL_NAME_MAX_CHARACTERS = 64
export const MONGODB_NAME_MAX_BYTES = 63
export const NEO4J_NAME_MIN_CHARACTERS = 3
export const NEO4J_NAME_MAX_CHARACTERS = 63
export const QDRANT_NAME_MAX_CHARACTERS = 255

/** What MongoDB refuses in a database name: `/ \ . " $ * < > : | ?` and a space. */
const MONGODB_FORBIDDEN = /[/\\. "$*<>:|?]/u

/** A Neo4j database name: an ASCII letter, then ASCII letters, digits, `.` and `-`, three characters at least. No `i` flag, as the service. */
const NEO4J_NAME = /^[A-Za-z][A-Za-z0-9.-]{2,}$/u

/** Neo4j keeps the names that start so for itself, in any case. */
const NEO4J_RESERVED_PREFIX = 'system'

/** What Qdrant refuses in a collection name: `< > : " / \ | ? *` and every control character. */
const QDRANT_FORBIDDEN = /[<>:"/\\|?*\p{Cc}]/u

/** The Redis database indexes (`0` to `15`), as text: no sign and no leading zero, which is what the service reads. */
export const REDIS_INDEXES: readonly string[] = Array.from({ length: 16 }, (_, index) => String(index))

/** The one database a Redis Cluster has. */
export const REDIS_CLUSTER_INDEX = '0'

/** What of a database's instance decides what the database may be called. */
export interface DatabaseInstance {
  readonly engine: EngineName
  readonly topology: TopologyName
}

const isRedisCluster = ({ engine, topology }: DatabaseInstance): boolean => engine === 'REDIS' && topology === 'CLUSTER'

const byteLength = (text: string): number => new TextEncoder().encode(text).length

export const DATABASE_NAME_REQUIRED = 'Enter the database name.'
export const COLLECTION_NAME_REQUIRED = 'Enter the collection name.'
export const DATABASE_NAME_NUL = 'The name cannot contain a NUL character.'
export const REDIS_INDEX_MESSAGE = 'Use a database index from 0 to 15.'
export const REDIS_CLUSTER_MESSAGE = 'Use 0: a Redis Cluster has database 0 only.'
export const POSTGRES_NAME_MESSAGE = `The name is at most ${String(POSTGRES_NAME_MAX_BYTES)} bytes.`
export const MYSQL_NAME_MESSAGE = `The name is at most ${String(MYSQL_NAME_MAX_CHARACTERS)} characters.`
export const MONGODB_LENGTH_MESSAGE = `The name is at most ${String(MONGODB_NAME_MAX_BYTES)} bytes.`
export const MONGODB_CHARACTERS_MESSAGE = 'Do not use spaces or any of / \\ . " $ * < > : | ?'
export const NEO4J_NAME_MESSAGE = `Use ${String(NEO4J_NAME_MIN_CHARACTERS)} to ${String(NEO4J_NAME_MAX_CHARACTERS)} characters: a letter, then letters, digits, . or -.`
export const NEO4J_RESERVED_MESSAGE = 'Neo4j keeps the names that start with system for itself.'
export const QDRANT_LENGTH_MESSAGE = `The name is at most ${String(QDRANT_NAME_MAX_CHARACTERS)} characters.`
export const QDRANT_CHARACTERS_MESSAGE = 'Do not use control characters or any of < > : " / \\ | ? *'

/** What the field under the name says about the engine's rule. A Redis Cluster has a hint of its own (`databaseNameHint`). */
export const DATABASE_NAME_HINT: Record<EngineName, string> = {
  MONGODB: `Up to ${String(MONGODB_NAME_MAX_BYTES)} bytes, with no space and none of / \\ . " $ * < > : | ?`,
  REDIS: 'A database index from 0 to 15.',
  POSTGRES: `Up to ${String(POSTGRES_NAME_MAX_BYTES)} bytes.`,
  MYSQL: `Up to ${String(MYSQL_NAME_MAX_CHARACTERS)} characters.`,
  NEO4J: `${String(NEO4J_NAME_MIN_CHARACTERS)} to ${String(NEO4J_NAME_MAX_CHARACTERS)} letters, digits, . or -, starting with a letter and not with system. It is saved in lower case.`,
  QDRANT: `Up to ${String(QDRANT_NAME_MAX_CHARACTERS)} characters, with none of < > : " / \\ | ? * and no control character`
}

export const REDIS_CLUSTER_HINT = 'A Redis Cluster has database 0 only, so this is always 0.'

/** What the field under the name says on this instance. */
export const databaseNameHint = (instance: DatabaseInstance): string =>
  isRedisCluster(instance) ? REDIS_CLUSTER_HINT : DATABASE_NAME_HINT[instance.engine]

/** What the form of a database that does not exist yet starts with: the only name a Redis Cluster takes, and nothing elsewhere. */
export const newDatabaseInput = (instance: DatabaseInstance): { name?: string } =>
  isRedisCluster(instance) ? { name: REDIS_CLUSTER_INDEX } : {}

/** The rule of the engine, past "not blank": the sentence for the text that breaks it, or `null` for a name it accepts. */
const NAME_PROBLEM: Record<EngineName, (name: string) => string | null> = {
  MONGODB: (name) => {
    if (byteLength(name) > MONGODB_NAME_MAX_BYTES) return MONGODB_LENGTH_MESSAGE

    return MONGODB_FORBIDDEN.test(name) ? MONGODB_CHARACTERS_MESSAGE : null
  },
  REDIS: (name) => (REDIS_INDEXES.includes(name) ? null : REDIS_INDEX_MESSAGE),
  POSTGRES: (name) => (byteLength(name) > POSTGRES_NAME_MAX_BYTES ? POSTGRES_NAME_MESSAGE : null),
  MYSQL: (name) => (name.length > MYSQL_NAME_MAX_CHARACTERS ? MYSQL_NAME_MESSAGE : null),
  NEO4J: (name) => {
    if (name.length > NEO4J_NAME_MAX_CHARACTERS || !NEO4J_NAME.test(name)) return NEO4J_NAME_MESSAGE

    return name.toLowerCase().startsWith(NEO4J_RESERVED_PREFIX) ? NEO4J_RESERVED_MESSAGE : null
  },
  QDRANT: (name) => {
    if (name.length > QDRANT_NAME_MAX_CHARACTERS) return QDRANT_LENGTH_MESSAGE

    return QDRANT_FORBIDDEN.test(name) ? QDRANT_CHARACTERS_MESSAGE : null
  }
}

/**
 * Why the instance refuses this (trimmed, not blank) name, or `null` when it accepts it. A NUL is every engine's: the service refuses it
 * as text. A Redis Cluster takes `0` alone, whatever else is wrong with the name.
 */
export const nameProblem = (instance: DatabaseInstance, name: string): string | null => {
  if (name.includes('\u0000')) return DATABASE_NAME_NUL
  if (isRedisCluster(instance)) return name === REDIS_CLUSTER_INDEX ? null : REDIS_CLUSTER_MESSAGE

  return NAME_PROBLEM[instance.engine](name)
}

/**
 * The name of an application database, rule for rule what the service reads (its `src/modules/appDatabase/input.mts`): trimmed, never
 * blank, no NUL, and the engine's own rule: PostgreSQL up to 63 bytes, MySQL up to 64 characters, MongoDB up to 63 bytes with none of
 * `/ \ . " $ * < > : | ?` and no space, Neo4j 3 to 63 ASCII letters, digits, `.` and `-` that start with a letter and not with `system`
 * (answered in lower case, which is how the service stores it), a Qdrant collection up to 255 characters with none of `< > : " / \ | ? *`
 * and no control character, Redis a database index `0` to `15`, and `0` alone on a Redis Cluster. Whether the name is taken on the
 * instance is the service's to say (`CONFLICT`).
 */
export const databaseNameSchema = (instance: DatabaseInstance) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, instance.engine === 'QDRANT' ? COLLECTION_NAME_REQUIRED : DATABASE_NAME_REQUIRED)
      .transform((name, context) => {
        const problem = nameProblem(instance, name)

        if (problem !== null) {
          context.addIssue(problem)
          return z.NEVER
        }

        return instance.engine === 'NEO4J' ? name.toLowerCase() : name
      })
  })

export type DatabaseNameFormInput = z.input<ReturnType<typeof databaseNameSchema>>
export type DatabaseNameFormValues = z.output<ReturnType<typeof databaseNameSchema>>

import type { EngineName } from '@/instances/engines'

/**
 * What an engine calls a credential and an application database, for the sentences and labels of the pages. Qdrant has no users: an
 * account of it is one API key, so its user name is the key's name and its password the key itself, and an application database of it is
 * a collection. Nothing else differs: the service's names stay `username`, `password` and `appDatabase` for every engine.
 */
export interface EngineWords {
  /** The name of a credential, as a field and a column label it, and in a sentence. */
  readonly nameLabel: string
  readonly name: string
  /** The name as a sentence about connections calls it. */
  readonly connectionName: string
  /** The secret of a credential, as a field and a column label it, in a sentence, and with its article. */
  readonly secretLabel: string
  readonly secret: string
  readonly aSecret: string
  /** What the show and hide buttons of an application database user's secret field say they show. */
  readonly userSecret: string
  /** An application database user: one, many, with its article, and the header of its column. */
  readonly user: string
  readonly users: string
  readonly aUser: string
  readonly userColumn: string
  /** The users of an instance, when there is none: "database users". */
  readonly databaseUsers: string
  /** What deleting one user, and every user of a database, takes with it: the start of the sentence. */
  readonly userDeletion: string
  readonly usersDeletion: string
  /** An application database: one, many, and as a label. */
  readonly database: string
  readonly databases: string
  readonly databaseLabel: string
  /** The title of the section of an instance's application databases. */
  readonly databasesTitle: string
}

/** The words of an engine that has users and databases, which is also what a table of several engines says. */
export const PLAIN_WORDS: EngineWords = {
  nameLabel: 'Username',
  name: 'username',
  connectionName: 'user name',
  secretLabel: 'Password',
  secret: 'password',
  aSecret: 'A password',
  userSecret: 'user password',
  user: 'user',
  users: 'users',
  aUser: 'a user',
  userColumn: 'User',
  databaseUsers: 'database users',
  userDeletion: 'The user, its stored password',
  usersDeletion: 'its users, their stored passwords',
  database: 'database',
  databases: 'databases',
  databaseLabel: 'Database',
  databasesTitle: 'Application databases'
}

const QDRANT_WORDS: EngineWords = {
  nameLabel: 'Key name',
  name: 'key name',
  connectionName: 'key name',
  secretLabel: 'API key',
  secret: 'API key',
  aSecret: 'An API key',
  userSecret: 'API key',
  user: 'API key',
  users: 'API keys',
  aUser: 'an API key',
  userColumn: 'Key name',
  databaseUsers: 'API keys',
  userDeletion: 'The API key',
  usersDeletion: 'its API keys',
  database: 'collection',
  databases: 'collections',
  databaseLabel: 'Collection',
  databasesTitle: 'Collections'
}

/** A word as the start of a sentence or a label; the rest is left as it is, so "API keys" keeps its capitals. */
export const capitalised = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

/** The words of each engine: a new engine has to say which it uses. */
export const ENGINE_WORDS: Readonly<Record<EngineName, EngineWords>> = {
  MONGODB: PLAIN_WORDS,
  REDIS: PLAIN_WORDS,
  POSTGRES: PLAIN_WORDS,
  MYSQL: PLAIN_WORDS,
  NEO4J: PLAIN_WORDS,
  QDRANT: QDRANT_WORDS
}

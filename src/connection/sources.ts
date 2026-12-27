import type { ConnectionInstance, ConnectionSource } from '@/connection/describe'

/** A management account as `dbAccount(id)` answers it for a connection panel. */
interface AccountConnection {
  readonly username: string
  readonly authDatabase: string | null
  readonly hostPattern: string | null
  readonly roles: readonly string[]
  readonly secretId: string | null
  readonly instance: ConnectionInstance
}

/** An application database user as `appDatabaseUser(id)` answers it for a connection panel. */
interface UserConnection {
  readonly username: string
  readonly authDatabase: string | null
  readonly hostPattern: string | null
  readonly roles: readonly string[]
  readonly secretId: string | null
  readonly appDatabase: { readonly name: string; readonly instance: ConnectionInstance }
}

/** A management account connects to its instance, not to one database. */
export const accountSource = (account: AccountConnection): ConnectionSource => ({
  instance: account.instance,
  database: null,
  user: {
    username: account.username,
    hostPattern: account.hostPattern,
    authDatabase: account.authDatabase,
    roles: account.roles
  },
  secretId: account.secretId
})

/** An application database user connects to its database, with the authentication database it has. */
export const userSource = (user: UserConnection): ConnectionSource => ({
  instance: user.appDatabase.instance,
  database: user.appDatabase.name,
  user: { username: user.username, hostPattern: user.hostPattern, authDatabase: user.authDatabase, roles: user.roles },
  secretId: user.secretId
})

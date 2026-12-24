import type { DocumentNode } from 'graphql'
import { print, visit } from 'graphql'
import { describe, expect, it } from 'vitest'

import { createGraphQLClient } from '@/api/client'
import { CTX_ADMIN_AUTHORIZATION, CTX_ADMIN_RESOURCE, CTX_LOGOUT, CTX_PUBLIC_AUTHORIZATION, ENDPOINT } from '@/api/endpoints'
import { RefreshDocument } from '@/api/operations/adminAuthorization/refresh'
import { AddSshHostKeyDocument } from '@/api/operations/adminResource/addSshHostKey'
import { AppDatabaseUserConnectionDocument } from '@/api/operations/adminResource/appDatabaseUserConnection'
import { ClientHeadingDocument } from '@/api/operations/adminResource/clientHeading'
import { ClientStatisticsDocument } from '@/api/operations/adminResource/clientStatistics'
import { CreateAppDatabaseDocument } from '@/api/operations/adminResource/createAppDatabase'
import { CreateAppDatabaseUserDocument } from '@/api/operations/adminResource/createAppDatabaseUser'
import { CreateDatacenterDocument } from '@/api/operations/adminResource/createDatacenter'
import { CreateDbAccountDocument } from '@/api/operations/adminResource/createDbAccount'
import { CreateDbInstanceDocument } from '@/api/operations/adminResource/createDbInstance'
import { CreateServiceCredentialDocument } from '@/api/operations/adminResource/createServiceCredential'
import { CreateSshIdentityDocument } from '@/api/operations/adminResource/createSshIdentity'
import { DatacenterDocument } from '@/api/operations/adminResource/datacenter'
import { DatacenterOptionsDocument } from '@/api/operations/adminResource/datacenterOptions'
import { DatacentersDocument } from '@/api/operations/adminResource/datacenters'
import { DbAccountConnectionDocument } from '@/api/operations/adminResource/dbAccountConnection'
import { DbInstanceDocument } from '@/api/operations/adminResource/dbInstance'
import { DbInstanceOptionsDocument } from '@/api/operations/adminResource/dbInstanceOptions'
import { DbInstancesDocument } from '@/api/operations/adminResource/dbInstances'
import { DeleteAppDatabaseDocument } from '@/api/operations/adminResource/deleteAppDatabase'
import { DeleteAppDatabaseUserDocument } from '@/api/operations/adminResource/deleteAppDatabaseUser'
import { DeleteDatacenterDocument } from '@/api/operations/adminResource/deleteDatacenter'
import { DeleteDbAccountDocument } from '@/api/operations/adminResource/deleteDbAccount'
import { DeleteDbInstanceDocument } from '@/api/operations/adminResource/deleteDbInstance'
import { DeleteServiceCredentialDocument } from '@/api/operations/adminResource/deleteServiceCredential'
import { DeleteSshHostKeyDocument } from '@/api/operations/adminResource/deleteSshHostKey'
import { DeleteSshIdentityDocument } from '@/api/operations/adminResource/deleteSshIdentity'
import { DomainDocument } from '@/api/operations/adminResource/domain'
import { EngineStatsDocument } from '@/api/operations/adminResource/engineStats'
import { GlobalStatsDocument } from '@/api/operations/adminResource/globalStats'
import { InstanceDatabasesDocument } from '@/api/operations/adminResource/instanceDatabases'
import { LinkSubdomainDatabaseUserDocument } from '@/api/operations/adminResource/linkSubdomainDatabaseUser'
import { NodeServersDocument } from '@/api/operations/adminResource/nodeServers'
import { RevealSecretDocument } from '@/api/operations/adminResource/revealSecret'
import { SessionDocument } from '@/api/operations/adminResource/session'
import { SetSshAddressesDocument } from '@/api/operations/adminResource/setSshAddresses'
import { SetSshUserIdentitiesDocument } from '@/api/operations/adminResource/setSshUserIdentities'
import { SshIdentitiesDocument } from '@/api/operations/adminResource/sshIdentities'
import { SshIdentityOptionsDocument } from '@/api/operations/adminResource/sshIdentityOptions'
import { SshServerDocument } from '@/api/operations/adminResource/sshServer'
import { UnlinkSubdomainDatabaseUserDocument } from '@/api/operations/adminResource/unlinkSubdomainDatabaseUser'
import { UpdateAppDatabaseDocument } from '@/api/operations/adminResource/updateAppDatabase'
import { UpdateAppDatabaseUserDocument } from '@/api/operations/adminResource/updateAppDatabaseUser'
import { UpdateDatacenterDocument } from '@/api/operations/adminResource/updateDatacenter'
import { UpdateDbAccountDocument } from '@/api/operations/adminResource/updateDbAccount'
import { UpdateDbInstanceDocument } from '@/api/operations/adminResource/updateDbInstance'
import { UpdateServiceCredentialDocument } from '@/api/operations/adminResource/updateServiceCredential'
import { UpdateSshIdentityDocument } from '@/api/operations/adminResource/updateSshIdentity'
import { LogoutDocument } from '@/api/operations/logout/logout'
import { LogoutAllDocument } from '@/api/operations/logout/logoutAll'
import { LoginAdminDocument } from '@/api/operations/publicAuthorization/loginAdmin'
import { SetupAdminDocument } from '@/api/operations/publicAuthorization/setupAdmin'
import { SetupStatusDocument } from '@/api/operations/publicAuthorization/setupStatus'
import { setAccessToken } from '@/api/tokenStore'

import { stubGraphQL } from '../helpers/graphql'

/** The text of a generated document, as the client sends it. */
const textOf = (document: DocumentNode): string => print(document)

describe('the operations the SPA sends', () => {
  const client = () => createGraphQLClient({ onSessionLost: () => undefined })

  it('reaches every service on its own endpoint, signed in or not as the endpoint needs', async () => {
    const stub = stubGraphQL({
      SetupStatus: { data: { setupStatus: { adminExists: true } } },
      SetupAdmin: { data: { setupAdmin: { accessToken: 'tok-1' } } },
      LoginAdmin: { data: { loginAdmin: { accessToken: 'tok-1' } } },
      Refresh: { data: { refresh: { status: true, accessToken: 'tok-2' } } },
      Session: { data: { session: { expiresAt: '2026-11-27T12:00:00.000Z' } } },
      Logout: { data: { logout: true } },
      LogoutAll: { data: { logoutAll: true } }
    })
    setAccessToken('tok-1')

    const c = client()
    await c.query(SetupStatusDocument, {}, CTX_PUBLIC_AUTHORIZATION).toPromise()
    await c
      .mutation(
        SetupAdminDocument,
        { email: 'a@example.test', password: 'a made-up password', setupToken: 'a made-up token' },
        CTX_PUBLIC_AUTHORIZATION
      )
      .toPromise()
    await c
      .mutation(
        LoginAdminDocument,
        { email: 'a@example.test', password: 'a made-up password', rememberMe: true },
        CTX_PUBLIC_AUTHORIZATION
      )
      .toPromise()
    await c.mutation(RefreshDocument, {}, CTX_ADMIN_AUTHORIZATION).toPromise()
    await c.query(SessionDocument, {}, CTX_ADMIN_RESOURCE).toPromise()
    await c.mutation(LogoutDocument, {}, CTX_LOGOUT).toPromise()
    await c.mutation(LogoutAllDocument, {}, CTX_LOGOUT).toPromise()

    expect(stub.calls.map((call) => [call.operationName, call.url, call.authorization])).toEqual([
      ['SetupStatus', ENDPOINT.publicAuthorization, null],
      ['SetupAdmin', ENDPOINT.publicAuthorization, null],
      ['LoginAdmin', ENDPOINT.publicAuthorization, null],
      ['Refresh', ENDPOINT.adminAuthorization, 'Bearer access:tok-1'],
      ['Session', ENDPOINT.adminResource, 'Bearer access:tok-1'],
      ['Logout', ENDPOINT.logout, 'Bearer access:tok-1'],
      ['LogoutAll', ENDPOINT.logout, 'Bearer access:tok-1']
    ])
    expect(stub.calls[2]?.variables).toEqual({ email: 'a@example.test', password: 'a made-up password', rememberMe: true })
  })

  // The refresh token lives in a signed httpOnly cookie. A document that selected it would be refused by the service,
  // and one that somehow got it would hold in JavaScript what the cookie exists to keep out of it.
  it('never selects a refresh token', () => {
    for (const document of [RefreshDocument, LoginAdminDocument, SetupAdminDocument]) {
      expect(textOf(document).toLowerCase()).not.toContain('refreshtoken')
    }
  })

  // `setupAdmin` and `loginAdmin` answer the access token and nothing else, and no query of the app asks for a
  // password or a secret: those are write-only in inputs (parent docs/security.md).
  it('selects no credential in a query', () => {
    for (const document of [SetupStatusDocument, SessionDocument]) {
      expect(textOf(document).toLowerCase()).not.toMatch(/password|secret|token/)
    }
  })

  // Phase 8: the instance's accounts keep their password write-only. A document asks `hasPassword` and `secretId` (a pointer, never a
  // value), and the one operation that answers plaintext is `revealSecret`, a mutation, so that nothing caches it.
  describe('the secrets of the management accounts', () => {
    const PHASE_8 = {
      Datacenters: DatacentersDocument,
      Datacenter: DatacenterDocument,
      DatacenterOptions: DatacenterOptionsDocument,
      CreateDatacenter: CreateDatacenterDocument,
      UpdateDatacenter: UpdateDatacenterDocument,
      DeleteDatacenter: DeleteDatacenterDocument,
      DbInstances: DbInstancesDocument,
      DbInstance: DbInstanceDocument,
      CreateDbInstance: CreateDbInstanceDocument,
      UpdateDbInstance: UpdateDbInstanceDocument,
      DeleteDbInstance: DeleteDbInstanceDocument,
      NodeServers: NodeServersDocument,
      CreateDbAccount: CreateDbAccountDocument,
      UpdateDbAccount: UpdateDbAccountDocument,
      DeleteDbAccount: DeleteDbAccountDocument,
      RevealSecret: RevealSecretDocument
    } as const

    // Phase 9: the application databases and their users keep theirs the same way, and the connection panel asks for the pointer to
    // the secret and for what a connection string is made of, never for the secret.
    const PHASE_9 = {
      DbInstanceOptions: DbInstanceOptionsDocument,
      InstanceDatabases: InstanceDatabasesDocument,
      CreateAppDatabase: CreateAppDatabaseDocument,
      UpdateAppDatabase: UpdateAppDatabaseDocument,
      DeleteAppDatabase: DeleteAppDatabaseDocument,
      CreateAppDatabaseUser: CreateAppDatabaseUserDocument,
      UpdateAppDatabaseUser: UpdateAppDatabaseUserDocument,
      DeleteAppDatabaseUser: DeleteAppDatabaseUserDocument,
      LinkSubdomainDatabaseUser: LinkSubdomainDatabaseUserDocument,
      UnlinkSubdomainDatabaseUser: UnlinkSubdomainDatabaseUserDocument,
      DbAccountConnection: DbAccountConnectionDocument,
      AppDatabaseUserConnection: AppDatabaseUserConnectionDocument
    } as const

    // Phase 10: the statistics count the passwords and name whose they are. They select numbers only.
    const PHASE_10 = {
      GlobalStats: GlobalStatsDocument,
      ClientHeading: ClientHeadingDocument,
      ClientStatistics: ClientStatisticsDocument,
      EngineStats: EngineStatsDocument
    } as const

    // Shared SSH identities, a server's other addresses and host keys, and the credentials of a service: their secrets are write-only too.
    const SSH_AND_CREDENTIALS = {
      AddSshHostKey: AddSshHostKeyDocument,
      CreateServiceCredential: CreateServiceCredentialDocument,
      CreateSshIdentity: CreateSshIdentityDocument,
      DeleteServiceCredential: DeleteServiceCredentialDocument,
      DeleteSshHostKey: DeleteSshHostKeyDocument,
      DeleteSshIdentity: DeleteSshIdentityDocument,
      SetSshAddresses: SetSshAddressesDocument,
      SetSshUserIdentities: SetSshUserIdentitiesDocument,
      SshIdentities: SshIdentitiesDocument,
      SshIdentityOptions: SshIdentityOptionsDocument,
      UpdateServiceCredential: UpdateServiceCredentialDocument,
      UpdateSshIdentity: UpdateSshIdentityDocument
    } as const

    const DOCUMENTS = { ...PHASE_8, ...PHASE_9, ...PHASE_10, ...SSH_AND_CREDENTIALS } as const

    /** The fields a document selects, by name, at any depth. */
    const fieldsOf = (document: DocumentNode): string[] => {
      const names: string[] = []

      visit(document, {
        Field(node) {
          names.push(node.name.value)
        }
      })

      return names
    }

    it('names each operation as its constant says, so that a test can find it on the wire', () => {
      for (const [name, document] of Object.entries(DOCUMENTS)) {
        expect(textOf(document)).toMatch(new RegExp(`^(query|mutation) ${name}\\b`))
      }
    })

    it('selects a plaintext in no document but revealSecret', () => {
      for (const [name, document] of Object.entries(DOCUMENTS)) {
        if (name === 'RevealSecret') continue

        const fields = fieldsOf(document)

        expect(fields).not.toContain('revealSecret')
        expect(fields).not.toContain('password')
        expect(fields).not.toContain('plaintext')
        expect(fields).not.toContain('secret')
        expect(fields).not.toContain('privateKey')
        expect(fields).not.toContain('passphrase')
        expect(fields).not.toContain('pin')
      }
    })

    it('asks the account for the pointer to its secret and whether it has one, never for the secret', () => {
      const fields = fieldsOf(DbInstanceDocument)

      expect(fields).toContain('hasPassword')
      expect(fields).toContain('secretId')
    })

    it('asks the users of an application database for the same pointer, and the connection panel for no more than a connection is made of', () => {
      const instanceFields = fieldsOf(DbInstanceDocument)

      expect(instanceFields.filter((field) => field === 'hasPassword')).toHaveLength(2)
      expect(instanceFields.filter((field) => field === 'secretId')).toHaveLength(2)

      for (const document of [DbAccountConnectionDocument, AppDatabaseUserConnectionDocument]) {
        const fields = fieldsOf(document)

        expect(fields).toContain('secretId')
        expect(fields).toContain('nodes')
        expect(fields).toContain('nodeRole')
        expect(fields).not.toContain('hasPassword')
        expect(fields).not.toContain('createdAt')
      }
    })

    it('reveals through a mutation that selects nothing else', () => {
      expect(textOf(RevealSecretDocument)).toMatch(/^mutation RevealSecret\(\$id: ID!\) \{/)
      expect(fieldsOf(RevealSecretDocument)).toEqual(['revealSecret'])
    })

    it('reaches the resource service with the access token, for every document', async () => {
      const stub = stubGraphQL(
        Object.fromEntries(Object.keys(DOCUMENTS).map((name) => [name, { data: null }])) as Record<string, { data: null }>
      )
      setAccessToken('tok-1')
      const c = client()

      // The variables fit no document in particular, so the documents are taken without their types.
      for (const [name, document] of Object.entries<DocumentNode>(DOCUMENTS)) {
        const variables = { id: 'x', input: {} }
        if (textOf(document).startsWith('query')) await c.query(document, variables, CTX_ADMIN_RESOURCE).toPromise()
        else await c.mutation(document, variables, CTX_ADMIN_RESOURCE).toPromise()
        expect(stub.calls.at(-1)?.operationName).toBe(name)
      }

      expect(stub.calls.map((call) => [call.url, call.authorization])).toEqual(
        Object.keys(DOCUMENTS).map(() => [ENDPOINT.adminResource, 'Bearer access:tok-1'])
      )
    })
  })

  describe('what a page asks for with its read', () => {
    /** The selection of one field of a document, on one line. */
    const selectionOf = (document: DocumentNode, field: string): string | undefined => {
      let found: string | undefined
      visit(document, {
        Field(node) {
          if (node.name.value === field && node.selectionSet !== undefined) {
            found = print(node.selectionSet).replace(/\s+/g, ' ')
          }
        }
      })

      return found
    }

    it('asks each application database which subdomains use it, with what names and links them', () => {
      expect(selectionOf(DbInstanceDocument, 'subdomains')).toBe('{ id idDomain fqdn unicodeFqdn }')
    })

    it('asks each credential of a service for the pointer to its secret and what is said of it', () => {
      expect(selectionOf(DomainDocument, 'credentials')).toBe('{ id kind label url username secretId notes }')
    })

    it('asks a server for its other addresses, its host keys and the identities of each user', () => {
      expect(selectionOf(SshServerDocument, 'sshAddresses')).toBe('{ id label host port }')
      expect(selectionOf(SshServerDocument, 'sshHostKeys')).toBe('{ id publicKey keyType fingerprint }')
      expect(selectionOf(SshServerDocument, 'identities')).toBe('{ id kind label location }')
    })

    it('asks each way a user logs in for its steps, the pointers to its secrets and its note', () => {
      expect(selectionOf(SshServerDocument, 'logins')).toBe('{ id methods passwordSecretId otpSecretId notes }')
    })
  })
})

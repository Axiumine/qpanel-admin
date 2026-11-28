import type { DocumentNode } from 'graphql'
import { print, visit } from 'graphql'
import { describe, expect, it } from 'vitest'

import { createGraphQLClient } from '@/api/client'
import { CTX_ADMIN_AUTHORIZATION, CTX_ADMIN_RESOURCE, CTX_LOGOUT, CTX_PUBLIC_AUTHORIZATION, ENDPOINT } from '@/api/endpoints'
import { RefreshDocument } from '@/api/operations/adminAuthorization/refresh'
import { CreateDatacenterDocument } from '@/api/operations/adminResource/createDatacenter'
import { CreateDbAccountDocument } from '@/api/operations/adminResource/createDbAccount'
import { CreateDbInstanceDocument } from '@/api/operations/adminResource/createDbInstance'
import { DatacenterDocument } from '@/api/operations/adminResource/datacenter'
import { DatacenterOptionsDocument } from '@/api/operations/adminResource/datacenterOptions'
import { DatacentersDocument } from '@/api/operations/adminResource/datacenters'
import { DbInstanceDocument } from '@/api/operations/adminResource/dbInstance'
import { DbInstancesDocument } from '@/api/operations/adminResource/dbInstances'
import { DeleteDatacenterDocument } from '@/api/operations/adminResource/deleteDatacenter'
import { DeleteDbAccountDocument } from '@/api/operations/adminResource/deleteDbAccount'
import { DeleteDbInstanceDocument } from '@/api/operations/adminResource/deleteDbInstance'
import { RevealSecretDocument } from '@/api/operations/adminResource/revealSecret'
import { SessionDocument } from '@/api/operations/adminResource/session'
import { UpdateDatacenterDocument } from '@/api/operations/adminResource/updateDatacenter'
import { UpdateDbAccountDocument } from '@/api/operations/adminResource/updateDbAccount'
import { UpdateDbInstanceDocument } from '@/api/operations/adminResource/updateDbInstance'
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
      CreateDbAccount: CreateDbAccountDocument,
      UpdateDbAccount: UpdateDbAccountDocument,
      DeleteDbAccount: DeleteDbAccountDocument,
      RevealSecret: RevealSecretDocument
    } as const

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
      for (const [name, document] of Object.entries(PHASE_8)) {
        expect(textOf(document)).toMatch(new RegExp(`^(query|mutation) ${name}\\b`))
      }
    })

    it('selects a plaintext in no document but revealSecret', () => {
      for (const [name, document] of Object.entries(PHASE_8)) {
        if (name === 'RevealSecret') continue

        const fields = fieldsOf(document)

        expect(fields).not.toContain('revealSecret')
        expect(fields).not.toContain('password')
        expect(fields).not.toContain('plaintext')
        expect(fields).not.toContain('secret')
      }
    })

    it('asks the account for the pointer to its secret and whether it has one, never for the secret', () => {
      const fields = fieldsOf(DbInstanceDocument)

      expect(fields).toContain('hasPassword')
      expect(fields).toContain('secretId')
    })

    it('reveals through a mutation that selects nothing else', () => {
      expect(textOf(RevealSecretDocument)).toMatch(/^mutation RevealSecret\(\$id: ID!\) \{/)
      expect(fieldsOf(RevealSecretDocument)).toEqual(['revealSecret'])
    })

    it('reaches the resource service with the access token, for every document', async () => {
      const stub = stubGraphQL(
        Object.fromEntries(Object.keys(PHASE_8).map((name) => [name, { data: null }])) as Record<string, { data: null }>
      )
      setAccessToken('tok-1')
      const c = client()

      for (const [name, document] of Object.entries(PHASE_8)) {
        const variables = { id: 'x', input: {} }
        if (textOf(document).startsWith('query')) await c.query(document, variables, CTX_ADMIN_RESOURCE).toPromise()
        else await c.mutation(document, variables, CTX_ADMIN_RESOURCE).toPromise()
        expect(stub.calls.at(-1)?.operationName).toBe(name)
      }

      expect(stub.calls.map((call) => [call.url, call.authorization])).toEqual(
        Object.keys(PHASE_8).map(() => [ENDPOINT.adminResource, 'Bearer access:tok-1'])
      )
    })
  })
})

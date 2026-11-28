import type { DocumentNode } from 'graphql'
import { print } from 'graphql'
import { describe, expect, it } from 'vitest'

import { createGraphQLClient } from '@/api/client'
import { CTX_ADMIN_AUTHORIZATION, CTX_ADMIN_RESOURCE, CTX_LOGOUT, CTX_PUBLIC_AUTHORIZATION, ENDPOINT } from '@/api/endpoints'
import { RefreshDocument } from '@/api/operations/adminAuthorization/refresh'
import { SessionDocument } from '@/api/operations/adminResource/session'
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
})

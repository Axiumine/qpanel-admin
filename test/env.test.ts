import { describe, expect, it } from 'vitest'

import { DEFAULT_ENDPOINTS } from '@/api/endpointPaths'
import { env, readEnv } from '@/env'

const source = (overrides: Partial<Record<string, string>> = {}): ImportMetaEnv => ({ ...overrides }) as unknown as ImportMetaEnv

describe('DEFAULT_ENDPOINTS', () => {
  // Each one is the `ENDPOINT` constant of the service it names; nginx and the dev proxy route on these exact strings.
  it('are the paths the four services answer on', () => {
    expect(DEFAULT_ENDPOINTS).toEqual({
      publicAuthorization: '/public-authorization',
      adminAuthorization: '/admin-authenticated-authorization',
      adminResource: '/admin-authenticated-resource',
      logout: '/logout'
    })
  })
})

describe('readEnv', () => {
  it('falls back to the same-origin paths when nothing is configured', () => {
    expect(readEnv(source())).toEqual({
      publicAuthorization: '/public-authorization',
      adminAuthorization: '/admin-authenticated-authorization',
      adminResource: '/admin-authenticated-resource',
      logout: '/logout',
      mapTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      sentryDsn: '',
      sentryEnvironment: 'development',
      appVersion: ''
    })
  })

  it('reads every variable when all are set', () => {
    expect(
      readEnv(
        source({
          VITE_GRAPHQL_ENDPOINT_PUBLIC_AUTHORIZATION: '/p-auth',
          VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_AUTHORIZATION: '/a-auth',
          VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_RESOURCE: '/a-res',
          VITE_GRAPHQL_ENDPOINT_LOGOUT: '/bye',
          VITE_SENTRY_DSN: 'https://public@collector.example.test/1',
          VITE_SENTRY_ENVIRONMENT: 'staging',
          VITE_MAP_TILE_URL: 'https://tiles.example.test/{z}/{x}/{y}.png',
          VITE_APP_VERSION: 'v1.2.3'
        })
      )
    ).toEqual({
      publicAuthorization: '/p-auth',
      adminAuthorization: '/a-auth',
      adminResource: '/a-res',
      logout: '/bye',
      mapTileUrl: 'https://tiles.example.test/{z}/{x}/{y}.png',
      sentryDsn: 'https://public@collector.example.test/1',
      sentryEnvironment: 'staging',
      appVersion: 'v1.2.3'
    })
  })

  // dotenv writes `KEY=` for "unset" and Vite hands that through as an empty string. Treating it as a present value
  // would point the client at the empty URL, which fetch resolves to the current page.
  it('treats an empty string as absent', () => {
    expect(
      readEnv(
        source({
          VITE_GRAPHQL_ENDPOINT_PUBLIC_AUTHORIZATION: '',
          VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_AUTHORIZATION: '',
          VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_RESOURCE: '',
          VITE_GRAPHQL_ENDPOINT_LOGOUT: '',
          VITE_SENTRY_DSN: '',
          VITE_SENTRY_ENVIRONMENT: '',
          VITE_APP_VERSION: ''
        })
      )
    ).toEqual(readEnv(source()))
  })
})

describe('the installed version', () => {
  const versionOf = (raw: string) => readEnv(source({ VITE_APP_VERSION: raw })).appVersion

  it.each(['v1.2.3', 'v10.20.30', 'v1.2.3-rc', 'v1.2.3-rc.10', 'v1.2.3-rc.1.beta2'])('is the release tag %s', (tag) => {
    expect(versionOf(tag)).toBe(tag)
  })

  it.each([
    '1.2.3',
    'v1.2',
    'v1.2.3.4',
    'xv1.2.3',
    'v1.2.3x',
    'v1.2.3-',
    'v1.2.3-rc.',
    'v1.2.3+build',
    'v1.2.3-4-g1a2b3c4',
    'main',
    '1111111111111111111111111111111111111111'
  ])('is empty for %s, which is no release tag', (raw) => {
    expect(versionOf(raw)).toBe('')
  })
})

describe('env', () => {
  it('is read from the real import.meta.env at module load', () => {
    expect(env).toEqual(readEnv(import.meta.env))
  })

  // `envDir: false` in vitest.config.ts: no developer's env file may move what these tests assert.
  it('is the defaults under test, because no env file is read', () => {
    expect(env).toEqual(readEnv(source()))
  })
})

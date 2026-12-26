import { DEFAULT_ENDPOINTS } from '@/api/endpointPaths'

/**
 * Build-time configuration, read once from `import.meta.env`.
 *
 * Every value has a default and nothing here throws. That is deliberate: the four endpoint paths are fixed by the
 * `ENDPOINT` constant each service exports, so they are not really configuration. A missing variable is the normal
 * case, not an error.
 *
 * ⚠️ Only public values may be added here. Every `VITE_`-prefixed variable is substituted into the client bundle at
 * build time, so it is published rather than merely read: never a credential, a token, a key or a password.
 */
export interface AppEnv {
  readonly publicAuthorization: string
  readonly adminAuthorization: string
  readonly adminResource: string
  readonly logout: string
  /** The tiles of the datacenter map, `{z}`, `{x}` and `{y}` in the address. OpenStreetMap's own by default. */
  readonly mapTileUrl: string
  /** Where Sentry's reports belong (a DSN is public by design). Empty leaves error reporting off. */
  readonly sentryDsn: string
  /** The environment a report is filed under. */
  readonly sentryEnvironment: string
  /** The tag of the installed release, `v1.2.3`, shown beside the app's name. Empty when the build was given none. */
  readonly appVersion: string
}

/** OpenStreetMap's tile server. A browser loads its images from there, so nginx's `img-src` names it too. */
export const DEFAULT_MAP_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

/** An empty string is treated as absent: dotenv writes `KEY=` for "unset", and so does the template. */
const value = (raw: string | undefined, fallback: string): string => (raw === undefined || raw === '' ? fallback : raw)

/**
 * A release tag, as the parent repo's `ops/deploy/deploy.sh` takes one (`v1.2.3`, `v1.2.3-rc.1`), and nothing else: a branch, a
 * commit or what `git describe` says between two tags is no installed version, so it reads as empty.
 */
const releaseTag = (raw: string | undefined): string =>
  raw?.match(/^v\d+\.\d+\.\d+(-[0-9A-Za-z]+(\.[0-9A-Za-z]+)*)?$/)?.[0] ?? ''

export const readEnv = (source: ImportMetaEnv): AppEnv => ({
  publicAuthorization: value(source.VITE_GRAPHQL_ENDPOINT_PUBLIC_AUTHORIZATION, DEFAULT_ENDPOINTS.publicAuthorization),
  adminAuthorization: value(
    source.VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_AUTHORIZATION,
    DEFAULT_ENDPOINTS.adminAuthorization
  ),
  adminResource: value(source.VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_RESOURCE, DEFAULT_ENDPOINTS.adminResource),
  logout: value(source.VITE_GRAPHQL_ENDPOINT_LOGOUT, DEFAULT_ENDPOINTS.logout),
  mapTileUrl: value(source.VITE_MAP_TILE_URL, DEFAULT_MAP_TILE_URL),
  sentryDsn: value(source.VITE_SENTRY_DSN, ''),
  sentryEnvironment: value(source.VITE_SENTRY_ENVIRONMENT, 'development'),
  appVersion: releaseTag(source.VITE_APP_VERSION)
})

export const env: AppEnv = readEnv(import.meta.env)

/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GRAPHQL_ENDPOINT_PUBLIC_AUTHORIZATION?: string
  readonly VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_AUTHORIZATION?: string
  readonly VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_RESOURCE?: string
  readonly VITE_GRAPHQL_ENDPOINT_LOGOUT?: string
  readonly VITE_MAP_TILE_URL?: string
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_SENTRY_ENVIRONMENT?: string
  readonly VITE_APP_VERSION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

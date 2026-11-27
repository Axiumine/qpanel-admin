/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GRAPHQL_ENDPOINT_PUBLIC_AUTHORIZATION?: string
  readonly VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_AUTHORIZATION?: string
  readonly VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_RESOURCE?: string
  readonly VITE_GRAPHQL_ENDPOINT_LOGOUT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/**
 * The paths the four GraphQL endpoints answer on, when the environment says nothing else.
 *
 * Paths, not URLs: the SPA and the four services share one origin (nginx in production, the Vite proxy in
 * development), so the signed httpOnly refresh cookie travels without CORS. Each one is the `ENDPOINT` constant
 * of the service it names, which is why they are not really configuration: the `VITE_GRAPHQL_ENDPOINT_*`
 * variables exist only so the app can be relocated behind a different nginx prefix without a code change.
 *
 * Its own module, with no `import.meta.env` in it, so `vite.config.ts` can read the same paths for the dev proxy
 * that the bundle reads for its requests.
 */
export const DEFAULT_ENDPOINTS = {
  publicAuthorization: '/public-authorization',
  adminAuthorization: '/admin-authenticated-authorization',
  adminResource: '/admin-authenticated-resource',
  logout: '/logout'
} as const

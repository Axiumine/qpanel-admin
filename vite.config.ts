import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { ProxyOptions } from 'vite'
import { defineConfig, loadEnv } from 'vite'

import { DEFAULT_ENDPOINTS } from './src/api/endpointPaths.ts'

/**
 * The four services, each as: the variable that moves its endpoint path, its default path, and the (server-side
 * only, never `VITE_`) variable that names where it listens in development.
 */
const SERVICES = [
  ['VITE_GRAPHQL_ENDPOINT_PUBLIC_AUTHORIZATION', DEFAULT_ENDPOINTS.publicAuthorization, 'DEV_PROXY_TARGET_PUBLIC_AUTHORIZATION'],
  [
    'VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_AUTHORIZATION',
    DEFAULT_ENDPOINTS.adminAuthorization,
    'DEV_PROXY_TARGET_ADMIN_AUTHENTICATED_AUTHORIZATION'
  ],
  [
    'VITE_GRAPHQL_ENDPOINT_ADMIN_AUTHENTICATED_RESOURCE',
    DEFAULT_ENDPOINTS.adminResource,
    'DEV_PROXY_TARGET_ADMIN_AUTHENTICATED_RESOURCE'
  ],
  ['VITE_GRAPHQL_ENDPOINT_LOGOUT', DEFAULT_ENDPOINTS.logout, 'DEV_PROXY_TARGET_LOGOUT']
] as const

/**
 * SPA, single origin.
 *
 * The four GraphQL endpoints are reached through same-origin paths (`/public-authorization`, `/logout`, …) that nginx
 * proxies to the four services. That is not a convenience: the refresh token is a signed httpOnly cookie, and a
 * cross-origin request would need both `SameSite=None` on the cookie and a CORS allow-list on every service to carry
 * it (and `SameSite=Strict` is a rule of the auth model). Single origin removes the whole problem, and
 * `credentials: 'include'` in the fetch options is then enough.
 *
 * In development nginx is not in the picture, so the proxy table below stands in for it. Where each service listens
 * comes from the repo's env file (`DEV_PROXY_TARGET_*`, see `env.example`) and from nowhere else: no host or port is
 * written in this file. A service that is not running fails that one endpoint and leaves the rest of the app working.
 *
 * `PORT` is read through `loadEnv` rather than hardcoded, so the `env.example` template stays the single place the
 * port is written. The third argument is `''` (no prefix filter) because `PORT` and the proxy targets are
 * build-time-only variables and deliberately not `VITE_`-prefixed: prefixing them would inline them into the client
 * bundle, where they mean nothing.
 */
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const proxy: Record<string, ProxyOptions> = {}
  const missing: string[] = []

  for (const [pathVariable, defaultPath, targetVariable] of SERVICES) {
    const target = env[targetVariable]

    if (target === undefined || target === '') missing.push(targetVariable)
    else proxy[env[pathVariable] || defaultPath] = { target }
  }

  if (command === 'serve' && missing.length > 0) {
    throw new Error(`The dev proxy has no target for: ${missing.join(', ')}. Set them in the env file (see env.example).`)
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@gql': fileURLToPath(new URL('./src/gql', import.meta.url))
      }
    },
    server: {
      host: '127.0.0.1',
      port: Number(env.PORT ?? 3141),
      proxy
    },
    build: {
      sourcemap: true
    }
  }
})

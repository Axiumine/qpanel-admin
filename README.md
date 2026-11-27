# qpanel-admin

qPanel's only frontend: a React 19 single-page app for the one admin of the back office. It talks to four GraphQL services through
one origin and keeps no secret anywhere the browser could read it back.

Stack: Vite 8, React 19, TypeScript 6 strict, TanStack Router (code route tree), urql with `@urql/exchange-auth`, GraphQL Codegen
`client-preset`, Tailwind 4 and Radix. Tests: Vitest 5 (jsdom) and Stryker 10. Node `^26.13.1`, Yarn 4.18.1.

## Routes

| Path | Page | Guard |
|---|---|---|
| `/` | Dashboard, inside the app shell (sidebar, header, main) | redirects to `/login?redirect=<where you were going>` with no session |
| `/login` | Log in (page body arrives with the auth phase) | none |
| `/setup` | First-run setup (page body arrives with the auth phase) | none |
| anything else | Page not found, with a link back | none |

The shell's header shows the signed-in email and a "Log out" button. The button is disabled until the logout flow is wired.

## How the client talks to the services

`src/api/client.ts` builds one urql client with `cacheExchange`, then `authExchange`, then `mapExchange`, then `fetchExchange`.

- **Endpoints.** Four paths (`VITE_GRAPHQL_ENDPOINT_*`, defaults in `src/api/endpointPaths.ts`) on the page's own origin: nginx makes it one
  origin in production and the Vite proxy in development. That is what lets the httpOnly `SameSite=Strict` refresh cookie travel
  (`credentials: 'include'`) with no CORS. Each operation picks its service with a `CTX_*` constant from `src/api/endpoints.ts`.
- **Access token.** `Bearer access:<token>`, held in a module variable (`src/api/tokenStore.ts`), sent only to endpoints that check it.
- **Refresh.** An operation answered with 498 or `UNAUTHENTICATED`, or sent with no token at all, runs the `refresh` mutation (cookie
  `refresh_token`) and is retried. A 409 `REFRESH_RACE_RETRY` retries the refresh, twice.
- **Refresh breaker** (`src/api/refreshBreaker.ts`): one refresh in flight at a time. After a 429 or a transport failure the breaker
  opens for 1 s, doubling to 30 s, and the session is kept; success, or the browser's `online` event, resets it.
- **Session end.** 401, 412, 499 or `FORBIDDEN` from a service that needs a session, or a refresh the server refuses, clears the token and
  loads `/login` as a full page (`src/auth/leaveSession.ts`), which also drops the urql cache.
- **Method.** POST only (`preferGetMethod: false`): every service runs Apollo `csrfPrevention`.

## Environment

Copy `env.example` to `.env` (gitignored) and fill it in. Print key names only: `grep -oE '^[A-Za-z_0-9]+' .env`.

| Key | Used by | What |
|---|---|---|
| `PORT` | Vite dev server | 3141 |
| `VITE_GRAPHQL_ENDPOINT_*` | bundle | the four endpoint paths, optional: the defaults match the services |
| `DEV_PROXY_TARGET_*` | Vite dev server only | where `yarn dev` forwards each endpoint; required for `yarn dev` |
| `VITE_SENTRY_*` | nothing yet | reserved |
| `QODANA_TOKEN` | Qodana gate | this repo's own Qodana project |

Every `VITE_` value is compiled into the public bundle: never put a secret in one (Semgrep refuses the obvious names).

## Commands

| Command | What |
|---|---|
| `yarn dev` | Vite dev server on 127.0.0.1:3141, with the four services proxied |
| `yarn build` | codegen, type-check, `vite build` |
| `yarn codegen` | regenerate `src/gql/` from `schema/*.graphql` and `src/api/operations/` |
| `yarn typecheck` | `tsc --noEmit` over `src/`, `test/` and the configs |
| `yarn lint` / `yarn lint:check` | eslint and prettier, writing / checking |
| `yarn test` | Vitest |
| `yarn test:cov` | Vitest with 100% on statements, branches, functions and lines, then `scripts/coverage-audit.mjs` |
| `yarn semgrep` / `yarn semgrep:ci` | native Semgrep over `src/`, vendored rules in `semgrep/` |
| `yarn qodana` | the Qodana scan, as the hooks run it |

`yarn test:mutation` is for `pre-push` and CI only.

## GraphQL schemas and codegen

`schema/*.graphql` are committed copies of the four services' schemas (printed from their source on 2026-11-27); codegen reads them instead
of a running service, so it works offline and in CI. Documents live in `src/api/operations/<service>/`. `yarn codegen` writes one
directory per service under `src/gql/` (`gql.ts`, `graphql.ts`, `index.ts`), all committed.

## Gates

The same gates run in the local hooks (`.githooks/`, armed by `yarn install`: its `postinstall` sets `core.hooksPath`) and in
`.github/workflows/gates.yml`, on the owner's self-hosted runners:

- `pre-commit`: secret guard, lint, type-check, coverage, Qodana.
- `pre-push`: secret guard, Semgrep, trivy, lint, type-check, coverage (100 on all four metrics), mutation (score 100), Qodana.

Never lower a threshold, never exclude a file from Stryker or coverage (`coverage-exempt.txt` takes exact paths with a reason), never skip
a gate. The traps of this repo are in [`CLAUDE.md`](./CLAUDE.md).

import { vi } from 'vitest'

/**
 * The GraphQL test double, installed at the `fetch` layer rather than as a urql mock client.
 *
 * Everything above `fetch` is then the real thing: `cacheExchange`, `authExchange` (including the pre-emptive refresh
 * and the 498 retry), the status extraction in `src/api/errors.ts`, and the `mapExchange` that ends a dead session. A
 * mock client would stub all of that out and the tests would assert that the mock returns what the mock was told to
 * return.
 *
 * Replies are queued per operation name, so a test can say "the first Session fails with 498, the Refresh succeeds,
 * the retry succeeds" and get exactly that sequence.
 */
export interface GraphQLReply {
  /** The `data` field of the response body. */
  data?: unknown
  /**
   * The `errors` field. Present means urql builds a `CombinedError`; the `status` below is what `statusOf` reads off
   * `error.response`, which is how the services transport their 4xx vocabulary.
   */
  errors?: readonly unknown[]
  /** HTTP status. Defaults to 200. */
  status?: number
  /** Never settles, pinning the operation at `fetching: true`. */
  pending?: boolean
  /** Answers only once this promise has settled: a test that must act while the request is in flight holds it open. */
  gate?: Promise<unknown>
  /** Rejects the request the way an offline browser does: no response, no status. */
  networkError?: string
}

export interface GraphQLCall {
  readonly operationName: string
  readonly variables: Record<string, unknown>
  readonly url: string
  readonly method: string
  readonly authorization: string | null
  readonly credentials: RequestCredentials | undefined
}

export interface GraphQLStub {
  /** Every request the code under test sent, in order. */
  readonly calls: GraphQLCall[]
}

/** A queue per operation name. A single reply is shorthand for a queue of one that repeats. */
export type GraphQLReplies = Record<string, GraphQLReply | readonly GraphQLReply[]>

const NEVER = new Promise<Response>(() => {
  /* deliberately never settles */
})

const EMPTY_UNLESS_CONFIGURED: Readonly<Partial<Record<string, unknown>>> = {
  DbInstances: { dbInstances: { total: 0, items: [] } },
  IsoImages: { isoImages: { total: 0, items: [] } },
  Gpus: { gpus: { total: 0, items: [] } },
  DatacenterProviderOptions: { datacenterProviders: { total: 0, items: [] } },
  DatacenterProviderLogos: { datacenterProviders: { items: [] } },
  RegistrarIcons: { registrars: { items: [] } },
  // The second table of the domains page.
  LanDomains: { domains: { total: 0, items: [] } },
  // The header of every signed-in page reads the page's note.
  PageNote: { pageNote: null }
}

const headerOf = (init: RequestInit | undefined, name: string): string | null => {
  const headers = init?.headers
  if (headers === undefined) return null
  if (headers instanceof Headers) return headers.get(name)

  const entries = Array.isArray(headers) ? headers : Object.entries(headers as Record<string, string>)
  const found = entries.find(([key]) => key.toLowerCase() === name.toLowerCase())
  return found?.[1] ?? null
}

const jsonResponse = (reply: GraphQLReply): Response =>
  new Response(JSON.stringify({ data: reply.data ?? null, errors: reply.errors }), {
    status: reply.status ?? 200,
    headers: { 'content-type': 'application/json' }
  })

/**
 * Replaces `globalThis.fetch` for the duration of the test. `unstubGlobals` in vitest.config.ts puts the original
 * back afterwards, so nothing has to be undone by hand.
 */
export const stubGraphQL = (replies: GraphQLReplies): GraphQLStub => {
  const queues = new Map<string, GraphQLReply[]>(
    Object.entries(replies).map(([name, reply]) => [name, Array.isArray(reply) ? [...reply] : [reply as GraphQLReply]])
  )

  const calls: GraphQLCall[] = []

  vi.stubGlobal('fetch', (input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? '{}')) as { operationName?: string; variables?: Record<string, unknown> }
    const operationName = body.operationName ?? '(anonymous)'

    // The settings page reads the ISO images as it opens, a server's form the GPU models, the domains list the registrars' icons and the LAN websites, the datacenter pages the
    // providers and their logos, and a datacenter's page its instances; many tests only pass
    // through them: unless a test says what the service answers, the list is empty and the request is not counted among the calls.
    const empty = EMPTY_UNLESS_CONFIGURED[operationName]

    if (empty !== undefined && !queues.has(operationName)) return Promise.resolve(jsonResponse({ data: empty }))

    calls.push({
      operationName,
      variables: body.variables ?? {},
      url: String(input),
      method: init?.method ?? 'GET',
      authorization: headerOf(init, 'authorization'),
      credentials: init?.credentials
    })

    const queue = queues.get(operationName)

    // A loud failure, not a default reply: an operation nobody expected is the interesting half of a regression, and
    // answering it with an empty result hides it behind a rendering assertion.
    if (queue === undefined) throw new Error(`No response configured for operation «${operationName}»`)

    // The last reply in a queue repeats, so a test that does not care how many times a component refetches does not
    // have to count.
    const reply = queue.length > 1 ? (queue.shift() as GraphQLReply) : (queue[0] as GraphQLReply)

    if (reply.pending === true) return NEVER
    if (reply.networkError !== undefined) return Promise.reject(new Error(reply.networkError))
    if (reply.gate !== undefined) return reply.gate.then(() => jsonResponse(reply))

    return Promise.resolve(jsonResponse(reply))
  })

  return { calls }
}

/** A reply held back until `release` is called: the `gate` of a `GraphQLReply`. */
export const held = () => {
  let release: () => void = () => undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })

  return { gate, release }
}

/**
 * The shape koa-utils' `throwGraphQLError(status, title, description)` puts on the wire (the public, refresh and logout
 * services).
 *
 * `code` is the fourth argument because only one of those errors carries one: the lost refresh race, which
 * qpanel-common raises with `REFRESH_RACE_RETRY`.
 */
export const graphQLError = (title: string, description?: string, status = 400, code?: string) => ({
  message: title,
  extensions: {
    http: { status },
    ...(description === undefined ? {} : { description }),
    ...(code === undefined ? {} : { code })
  }
})

/** The shape the resource service puts on the wire: a code and the one fixed message the code owns. Nothing else. */
export const codedError = (code: string, message: string) => ({ message, extensions: { code } })

/** The answer of `setupStatus`: whether the one admin account exists yet. */
export const setupStatus = (adminExists: boolean) => ({ data: { setupStatus: { adminExists } } })

/** The answer of `loginAdmin` and `setupAdmin` when they work: the bare access token, as the services mint it. */
export const loginAdminOk = (accessToken: string) => ({ data: { loginAdmin: { accessToken } } })
export const setupAdminOk = (accessToken: string) => ({ data: { setupAdmin: { accessToken } } })

/** What the public service answers when it refuses: the status, the title and the sentence it owns. */
export const refusedBy = (status: number, title: string, description?: string) => ({
  errors: [graphQLError(title, description, status)],
  status
})

/** The answer of `me`: who the session belongs to. */
export const meOk = (email: string) => ({ data: { me: { email } } })

/** What the resource service answers when an account operation refuses: the code and its fixed message, in a 200. */
export const refusedWithCode = (code: string, message: string) => ({ errors: [codedError(code, message)] })

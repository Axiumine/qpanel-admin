import type { CodegenConfig } from '@graphql-codegen/cli'

/**
 * One project per endpoint, not one merged schema.
 *
 * The four endpoints are four independent GraphQL servers that happen to share a browser. Merging them into a single
 * schema would invent an API that exists nowhere: `logout` and `session` would end up on the same `Query`/`Mutation`
 * pair, and a document could be written that type-checks against the merged shape while no single server can answer
 * it. Keeping them apart also means a document physically cannot be sent to the wrong endpoint: the `graphql()`
 * helper it was built with only knows its own schema, and `src/api/endpoints.ts` maps it back to the one URL that
 * serves it.
 *
 * The schemas are the committed copies under `schema/`, so codegen needs no running service. A copy can drift from
 * its service: read the header of each file before trusting it.
 *
 * `documents` is scoped per endpoint for the same reason. A document living under `src/api/operations/adminResource/`
 * is typed against the admin-resource schema only.
 */
const preset = 'client' as const

/**
 * Shared by all four projects.
 *
 * `fragmentMasking: false`: the app reads fragment fields directly off the query result rather than threading
 * `useFragment` through every component, which is the right trade for a codebase this size. `enumsAsTypes` keeps the
 * generated enums as string unions, so a sort column can be carried in the URL search params and handed to the query
 * without a cast.
 */
const presetConfig = { fragmentMasking: false }

const config = {
  enumsAsTypes: true,
  skipTypename: true,
  useTypeImports: true
}

/**
 * The resource schema's one custom scalar. `JSONObject` carries the flat `params` of a database instance: an object of string, number
 * or boolean values (the service refuses anything else), which codegen would otherwise type as `any`.
 */
const resourceConfig = {
  ...config,
  scalars: { JSONObject: '{ readonly [key: string]: string | number | boolean }' }
}

const codegenConfig: CodegenConfig = {
  config: { useTypeImports: true },
  generates: {
    'src/gql/publicAuthorization/': {
      schema: 'schema/public-authorization.graphql',
      documents: 'src/api/operations/publicAuthorization/**/*.ts',
      preset,
      presetConfig,
      config
    },
    'src/gql/adminAuthorization/': {
      schema: 'schema/admin-authenticated-authorization.graphql',
      documents: 'src/api/operations/adminAuthorization/**/*.ts',
      preset,
      presetConfig,
      config
    },
    'src/gql/logout/': {
      schema: 'schema/logout.graphql',
      documents: 'src/api/operations/logout/**/*.ts',
      preset,
      presetConfig,
      config
    },
    'src/gql/adminResource/': {
      schema: 'schema/admin-authenticated-resource.graphql',
      documents: 'src/api/operations/adminResource/**/*.ts',
      preset,
      presetConfig,
      config: resourceConfig
    }
  }
}

export default codegenConfig

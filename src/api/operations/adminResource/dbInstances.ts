import { graphql } from '@gql/adminResource'

/**
 * One page of database instances, with how many match in all: the columns of the list and nothing more (the page of one instance asks
 * for the rest). `$search` matches the name, the version, the replica set name, the SRV host and the host of any node; `$engine`
 * keeps exactly that one; `$environment` keeps every instance that serves it; `$idDatacenter` keeps the instances that have a node
 * there, and `$idDatacenterProvider` those that have one in any datacenter of that provider.
 *
 * `$sort` is the columns to sort by, `{ field, direction }` in the order they apply; empty is the service's default, name ascending.
 * Ties are broken by id on the service's side, so a page is the same page when it is asked for again.
 */
export const DbInstancesDocument = graphql(`
  query DbInstances(
    $search: String
    $filter: DbInstanceFilter
    $sort: [DbInstanceSort!]
    $limit: Int
    $offset: Int
    $engine: DbEngine
    $environment: Environment
    $idDatacenter: ID
    $idDatacenterProvider: ID
  ) {
    dbInstances(
      search: $search
      filter: $filter
      sort: $sort
      limit: $limit
      offset: $offset
      engine: $engine
      environment: $environment
      idDatacenter: $idDatacenter
      idDatacenterProvider: $idDatacenterProvider
    ) {
      total
      items {
        id
        engine
        name
        version
        topology
        environments
        nodes {
          id
          idDatacenter
          datacenterName
        }
        createdAt
      }
    }
  }
`)

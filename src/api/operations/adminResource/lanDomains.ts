import { graphql } from '@gql/adminResource'

/**
 * One page of the LAN websites, with how many match in all: the second table of the domains page. `kind: LAN` is what keeps them
 * apart from the public domains, which `domains` answers when no kind is said. A website has a name and perhaps a client, so those
 * are the columns, the filters and the sorts.
 */
export const LanDomainsDocument = graphql(`
  query LanDomains($filter: DomainFilter, $sort: [DomainSort!], $limit: Int, $offset: Int) {
    domains(kind: LAN, filter: $filter, sort: $sort, limit: $limit, offset: $offset) {
      total
      items {
        id
        name
        unicodeName
        idClient
        clientName
      }
    }
  }
`)

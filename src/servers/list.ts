import type { ServerFilter, ServerSortField } from '@gql/adminResource/graphql'

import type { ListFilters } from '@/lists/filters'
import { DATE_FILTER, NUMBER_FILTER, TEXT_FILTER } from '@/lists/filters'
import type { ServerAddresses } from '@/servers/addresses'
import type { Hardware } from '@/servers/hardware'

/** A server as a line of a list of servers has it. */
export interface ServerRow extends ServerAddresses {
  readonly id: string
  readonly name: string
  readonly notes?: string | null
  readonly idDatacenter: string
  readonly datacenterName: string
  readonly cpuCount?: number | null
  readonly ramGb?: number | null
  readonly disks: Hardware['disks']
  readonly raidGroups: Hardware['raidGroups']
  readonly isoImage?: { readonly name: string; readonly imageDataUrl?: string | null } | null
  readonly createdAt: string
}

/** What each column sorts servers by, by column id. The actions have no sort. */
export const SERVER_SORT_FIELDS: Readonly<Partial<Record<string, ServerSortField>>> = {
  isoImage: 'ISO_IMAGE',
  name: 'NAME',
  datacenterName: 'DATACENTER_NAME',
  cpuCount: 'CPU_COUNT',
  ramGb: 'RAM_GB',
  disks: 'DISK_GB',
  createdAt: 'CREATED_AT'
}

/** How each column filters servers, by column id. The disks by what they hold together, in GB. */
export const SERVER_FILTERS: ListFilters<ServerFilter> = {
  isoImage: { ...TEXT_FILTER, field: 'isoImage' },
  name: { ...TEXT_FILTER, field: 'name' },
  datacenterName: { ...TEXT_FILTER, field: 'datacenterName' },
  cpuCount: { ...NUMBER_FILTER, field: 'cpuCount' },
  ramGb: { ...NUMBER_FILTER, field: 'ramGb' },
  disks: { ...NUMBER_FILTER, field: 'diskGb' },
  createdAt: { ...DATE_FILTER, field: 'createdAt' }
}

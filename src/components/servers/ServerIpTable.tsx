import type { ReactNode } from 'react'

import { IconGlobe, IconShield, IconSwap } from '@/components/ui/icons'
import type { LineColumn } from '@/components/ui/LineTable'
import { Line, LineTable } from '@/components/ui/LineTable'
import { OneLine } from '@/components/ui/OneLine'
import { EMPTY_CELL } from '@/lib/format'
import type { ReverseDns, ServerAddresses } from '@/servers/addresses'
import type { IpRow, IpType } from '@/servers/ipRows'
import { ipRows } from '@/servers/ipRows'

/** The icon before each type of address. */
const TYPE_ICONS: Readonly<Record<IpType, ReactNode>> = {
  Public: <IconGlobe />,
  Private: <IconShield />,
  Floating: <IconSwap />
}

const COLUMNS: readonly LineColumn<IpRow>[] = [
  {
    header: 'IP address',
    sizing: 'w-[34%] max-w-0',
    value: (row) => row.order,
    filterValue: (row) => row.address,
    cell: (row) => <OneLine className="font-mono">{row.address}</OneLine>
  },
  {
    header: 'Version',
    sizing: 'w-[12%] max-w-0',
    value: (row) => row.version,
    filter: 'choice',
    cell: (row) => row.version
  },
  {
    header: 'Type',
    sizing: 'w-[14%] max-w-0',
    value: (row) => row.type,
    filter: 'choice',
    cell: (row) => (
      <span className="flex items-center gap-2">
        {TYPE_ICONS[row.type]}
        {row.type}
      </span>
    )
  },
  {
    header: 'Reverse DNS',
    sizing: 'w-[40%] max-w-0',
    value: (row) => row.reverseDns,
    cell: (row) => (row.reverseDns === null ? EMPTY_CELL : <OneLine>{row.reverseDns}</OneLine>)
  }
]

interface ServerIpTableProps {
  server: ServerAddresses
  /** The reverse DNS names of its public addresses. */
  reverseDns: readonly ReverseDns[]
}

/**
 * Every IP address of a server with its reverse DNS name, a line each: IPv4 first and then IPv6, each by its value, until a header is
 * pressed. Every column sorts and filters. The addresses are changed by the server's form.
 */
export const ServerIpTable = ({ server, reverseDns }: ServerIpTableProps) => {
  const rows = ipRows(server, reverseDns)

  return (
    <section aria-label="IP addresses" className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">IP addresses</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">No IP address.</p>
      ) : (
        <LineTable
          label="IP addresses"
          rows={rows}
          columns={COLUMNS}
          withoutActions
          line={(row) => <Line row={row} columns={COLUMNS} />}
        />
      )}
    </section>
  )
}

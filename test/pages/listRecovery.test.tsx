import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { auditActions, auditEvents, auditPage } from '../helpers/audit'
import { callsOf } from '../helpers/calls'
import { clientRows, clientsPage } from '../helpers/clients'
import {
  datacenterDetail,
  datacenterMap,
  datacenterProviderDetail,
  datacenterRows,
  datacentersPage
} from '../helpers/datacenters'
import { domainRows, domainsPage, PICKERS } from '../helpers/domains'
import { press } from '../helpers/forms'
import type { GraphQLReplies, GraphQLReply } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { instanceRows, instancesPage } from '../helpers/instances'
import { registrarRows, registrarsPage } from '../helpers/registrars'
import { renderRoute } from '../helpers/render'
import { serverRow, serversPage } from '../helpers/servers'
import { sshIdentity, sshIdentityPage } from '../helpers/ssh'

interface List {
  readonly path: string
  /** The name of the list's query. */
  readonly operation: string
  /** A page of the list, of 26 rows in all. */
  readonly rows: GraphQLReply
  /** What else the page asks. */
  readonly others: GraphQLReplies
  /** The heading over the list. */
  readonly heading: string
}

const serverRows = (count: number) => Array.from({ length: count }, (_, index) => serverRow(index + 1))
const identityRows = (count: number) => Array.from({ length: count }, (_, index) => sshIdentity(index + 1))

const LISTS: readonly (readonly [string, List])[] = [
  [
    'registrars',
    {
      path: '/settings/registrars',
      operation: 'Registrars',
      rows: registrarsPage(registrarRows(1, 25), 26),
      others: {},
      heading: 'Registrars'
    }
  ],
  [
    'datacenters',
    {
      path: '/datacenters',
      operation: 'Datacenters',
      rows: datacentersPage(datacenterRows(1, 25), 26),
      others: { DatacenterMap: datacenterMap() },
      heading: 'Datacenters'
    }
  ],
  [
    'servers of a datacenter',
    {
      path: '/datacenters/dc-1',
      operation: 'Servers',
      rows: serversPage(serverRows(25), 26),
      others: { Datacenter: datacenterDetail(1), DbInstances: { pending: true } },
      heading: 'Servers'
    }
  ],
  [
    'domains',
    { path: '/domains', operation: 'Domains', rows: domainsPage(domainRows(1, 25), 26), others: PICKERS, heading: 'Domains' }
  ],
  [
    'clients',
    { path: '/clients', operation: 'Clients', rows: clientsPage(clientRows(1, 25), 26), others: {}, heading: 'Clients' }
  ],
  [
    'instances',
    {
      path: '/instances',
      operation: 'DbInstances',
      rows: instancesPage(instanceRows(1, 25), 26),
      others: { DatacenterOptions: datacentersPage([]) },
      heading: 'Instances'
    }
  ],
  [
    'SSH identities',
    {
      path: '/ssh-identities',
      operation: 'SshIdentities',
      rows: sshIdentityPage(identityRows(25), 26),
      others: {},
      heading: 'SSH identities'
    }
  ],
  [
    'audit log',
    {
      path: '/audit',
      operation: 'AuditEvents',
      rows: auditPage(auditEvents(26, 25), 26),
      others: { AuditActions: auditActions() },
      heading: 'Audit log'
    }
  ]
]

describe.each(LISTS)('the list of %s', (_name, { path, operation, rows, others, heading }) => {
  it('can be asked again after a page change that failed, and then shows that page', async () => {
    const stub = stubGraphQL({ ...others, [operation]: [rows, refusedWithCode('INTERNAL', 'x'), rows] })
    await renderRoute(path)
    fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))
    const again = await screen.findByRole('button', { name: 'Try again' })
    expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument()

    act(() => {
      again.focus()
    })
    press('Try again')

    expect(await screen.findByText('26–50 of 26')).toBeInTheDocument()
    // The toast goes with the line, a moment after the rows are drawn.
    await waitFor(() => {
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
    expect(callsOf(stub.calls, operation).map((call) => call.variables.offset)).toEqual([0, 25, 25])
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: heading }))
    })
  })
})

type Asked = Pick<List, 'path' | 'operation' | 'others'>

/** Every list and the map, which all say a failed read with a way to ask again. */
const ASKED_AGAIN: readonly (readonly [string, Asked])[] = [
  ...LISTS.map(([name, list]) => [`list of ${name}`, list] as const),
  ['list of GPU models', { path: '/settings/gpus', operation: 'Gpus', others: {} }],
  ['list of ISO images', { path: '/settings', operation: 'IsoImages', others: {} }],
  ['list of datacenter providers', { path: '/settings/datacenter-providers', operation: 'DatacenterProviders', others: {} }],
  [
    'list of servers of a provider',
    {
      path: '/datacenter-providers/prov-1/servers',
      operation: 'ProviderServers',
      others: { DatacenterProvider: datacenterProviderDetail(1) }
    }
  ],
  [
    'list of instances of a datacenter',
    {
      path: '/datacenters/dc-1',
      operation: 'DbInstances',
      others: { Datacenter: datacenterDetail(1), Servers: serversPage([]) }
    }
  ],
  ['map of the datacenters', { path: '/datacenters', operation: 'DatacenterMap', others: { Datacenters: datacentersPage([]) } }]
]

describe.each(ASKED_AGAIN)('a %s that cannot be read', (_name, { path, operation, others }) => {
  it('says it is asking again, then says a second failure anew', async () => {
    let answer = () => {}
    const gate = new Promise<void>((resolve) => {
      answer = resolve
    })
    const failed = refusedWithCode('INTERNAL', 'x')
    const stub = stubGraphQL({ ...others, [operation]: [failed, { ...failed, gate }] })
    await renderRoute(path)
    const again = await screen.findByRole('button', { name: 'Try again' })
    const first = await screen.findByRole('alert')
    act(() => {
      again.focus()
    })

    press('Try again')

    expect(await screen.findByText('Trying again…')).toHaveAttribute('role', 'status')
    expect(again).toHaveAttribute('aria-disabled', 'true')
    press('Try again')

    await act(async () => {
      answer()
    })

    // A new toast, which a screen reader reads out: the same words in the one already there would be silence.
    await waitFor(() => {
      expect(screen.getByRole('alert')).not.toBe(first)
    })
    expect(screen.getByRole('alert')).toHaveTextContent(first.textContent)
    expect(screen.queryByText('Trying again…')).not.toBeInTheDocument()
    expect(again).not.toHaveAttribute('aria-disabled')
    expect(again).toHaveFocus()
    expect(callsOf(stub.calls, operation)).toHaveLength(2)
  })
})

interface Deleting {
  readonly path: string
  readonly operation: string
  readonly mutation: string
  readonly others: GraphQLReplies
  readonly heading: string
  /** A page of the list with these numbers of rows, of `total` in all. */
  readonly page: (count: number, total: number) => GraphQLReply
  /** The name of the bin of the first row, and of the button that confirms. */
  readonly bin: string
  readonly confirm: string
}

const DELETING: readonly (readonly [string, Deleting])[] = [
  [
    'registrars',
    {
      path: '/settings/registrars',
      operation: 'Registrars',
      mutation: 'DeleteRegistrar',
      others: {},
      heading: 'Registrars',
      page: (count, total) => registrarsPage(registrarRows(1, count), total),
      bin: 'Delete registrar Registrar 1',
      confirm: 'Delete registrar'
    }
  ],
  [
    'datacenters',
    {
      path: '/datacenters',
      operation: 'Datacenters',
      mutation: 'DeleteDatacenter',
      others: { DatacenterMap: datacenterMap() },
      heading: 'Datacenters',
      page: (count, total) => datacentersPage(datacenterRows(1, count), total),
      bin: 'Delete datacenter Datacenter 1',
      confirm: 'Delete datacenter'
    }
  ],
  [
    'servers of a datacenter',
    {
      path: '/datacenters/dc-1',
      operation: 'Servers',
      mutation: 'DeleteServer',
      others: { Datacenter: datacenterDetail(1), DbInstances: { pending: true } },
      heading: 'Servers',
      page: (count, total) => serversPage(serverRows(count), total),
      bin: 'Delete server server-1',
      confirm: 'Delete server'
    }
  ]
]

describe.each(DELETING)(
  'a delete in the list of %s',
  (_name, { path, operation, mutation, others, heading, page, bin, confirm }) => {
    const ask = async () => {
      const button = await screen.findByRole('button', { name: bin })
      act(() => {
        button.focus()
      })
      fireEvent.click(button)
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: confirm }))

      return button
    }

    it('that is refused leaves the focus on the bin, which is the same button', async () => {
      stubGraphQL({ ...others, [operation]: page(2, 2), [mutation]: refusedWithCode('INTERNAL', 'x') })
      await renderRoute(path)

      const button = await ask()

      await screen.findByRole('alert')
      await waitFor(() => {
        expect(document.activeElement).toBe(button)
      })
    })

    it('that empties the last page goes to the page before, with the focus on the heading', async () => {
      const stub = stubGraphQL({
        ...others,
        [operation]: [page(25, 26), page(1, 26), page(0, 25), page(25, 25)],
        [mutation]: { data: { [`${mutation.charAt(0).toLowerCase()}${mutation.slice(1)}`]: true } }
      })
      await renderRoute(path)
      fireEvent.click(await screen.findByRole('button', { name: 'Next page' }))
      await screen.findByText('26–26 of 26')

      await ask()

      expect(await screen.findByText('1–25 of 25')).toBeInTheDocument()
      expect(callsOf(stub.calls, operation).map((call) => call.variables.offset)).toEqual([0, 25, 25, 0])
      await waitFor(() => {
        expect(document.activeElement).toBe(screen.getByRole('heading', { name: heading }))
      })
    })
  }
)

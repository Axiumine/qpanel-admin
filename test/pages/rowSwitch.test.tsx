import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { clientReply } from '../helpers/clients'
import { datacenterDetail } from '../helpers/datacenters'
import { domainReply, PICKERS } from '../helpers/domains'
import { press } from '../helpers/forms'
import type { GraphQLReplies, GraphQLReply } from '../helpers/graphql'
import { stubGraphQL } from '../helpers/graphql'
import { instanceDetail } from '../helpers/instances'
import { registrar } from '../helpers/registrars'
import { renderRoute } from '../helpers/render'

/**
 * Two rows of one page, one after the other: an address that changes only its id (a jump in the browser's history between
 * two entries of the same page) must never show, or save, the first row's values under the second row's id.
 */

interface EditPage {
  readonly label: string
  /** The route, with `1` and `2` as the ids' numbers. */
  readonly path: (number: number) => string
  /** The page's query, and its answer for a row. */
  readonly query: string
  readonly answer: (number: number) => GraphQLReply
  /** What the other queries of the page answer. */
  readonly others: GraphQLReplies
  /** The mutation "Save" sends, the button, and the id the row is saved under. */
  readonly mutation: string
  readonly button: string
  readonly id: (number: number) => string
}

const NAME = (number: number) => `row-${String(number)}.example.test`

const EDIT_PAGES: readonly EditPage[] = [
  {
    label: 'client',
    path: (number) => `/clients/cli-${String(number)}/edit`,
    query: 'Client',
    answer: (number) => clientReply({ id: `cli-${String(number)}`, legalName: NAME(number) }),
    others: {},
    mutation: 'UpdateClient',
    button: 'Save client',
    id: (number) => `cli-${String(number)}`
  },
  {
    label: 'domain',
    path: (number) => `/domains/dom-${String(number)}/edit`,
    query: 'Domain',
    answer: (number) => domainReply({ id: `dom-${String(number)}`, name: NAME(number), unicodeName: NAME(number) }),
    others: PICKERS,
    mutation: 'UpdateDomain',
    button: 'Save domain',
    id: (number) => `dom-${String(number)}`
  },
  {
    label: 'registrar',
    path: (number) => `/settings/registrars/reg-${String(number)}/edit`,
    query: 'Registrar',
    answer: (number) => ({ data: { registrar: registrar(number, { name: NAME(number) }) } }),
    others: {},
    mutation: 'UpdateRegistrar',
    button: 'Save registrar',
    id: (number) => `reg-${String(number)}`
  },
  {
    label: 'datacenter',
    path: (number) => `/datacenters/dc-${String(number)}/edit`,
    query: 'Datacenter',
    answer: (number) => datacenterDetail(number, { name: NAME(number) }),
    others: {},
    mutation: 'UpdateDatacenter',
    button: 'Save datacenter',
    id: (number) => `dc-${String(number)}`
  },
  {
    label: 'instance',
    path: (number) => `/instances/ins-${String(number)}/edit`,
    query: 'DbInstance',
    answer: (number) => instanceDetail(number, { name: NAME(number) }),
    others: { DatacenterOptions: { data: { datacenters: { total: 0, items: [] } } } },
    mutation: 'UpdateDbInstance',
    button: 'Save instance',
    id: (number) => `ins-${String(number)}`
  }
]

/** Each page after its name, which is how a test's title says it. */
const named = (pages: readonly EditPage[]) => pages.map((page) => [page.label, page] as const)

describe('an edit page whose address moves to another row', () => {
  it.each(named(EDIT_PAGES))('fills the %s form from the second row, and saves under its id', async (_label, page) => {
    const stub = stubGraphQL({
      ...page.others,
      [page.query]: [page.answer(1), page.answer(2)],
      [page.mutation]: { networkError: 'offline' }
    })
    const { router } = await renderRoute(page.path(1))
    const nameField = await screen.findByDisplayValue(NAME(1))
    fireEvent.change(nameField, { target: { value: 'typed on the first row' } })

    router.history.push(page.path(2))

    await waitFor(() => {
      expect(screen.getByDisplayValue(NAME(2))).toBeInTheDocument()
    })
    expect(screen.queryByDisplayValue('typed on the first row')).not.toBeInTheDocument()

    press(page.button)

    await waitFor(() => {
      expect(stub.calls.filter((call) => call.operationName === page.mutation)).toHaveLength(1)
    })
    const sent = stub.calls.find((call) => call.operationName === page.mutation)
    expect(sent?.variables).toMatchObject({ id: page.id(2) })
    expect(JSON.stringify(sent?.variables)).toContain(NAME(2))
  })

  // While the second row is being read, nothing of the first is on show under its address.
  it.each(named(EDIT_PAGES))('shows nothing of the first %s while the second is loading', async (_label, page) => {
    stubGraphQL({ ...page.others, [page.query]: [page.answer(1), { pending: true }] })
    const { router } = await renderRoute(page.path(1))
    await waitFor(() => {
      expect(screen.getByDisplayValue(NAME(1))).toBeInTheDocument()
    })

    router.history.push(page.path(2))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(page.path(2))
      expect(screen.queryByDisplayValue(NAME(1))).not.toBeInTheDocument()
    })
    expect(screen.queryByRole('button', { name: page.button })).not.toBeInTheDocument()
  })
})

describe('a detail page whose address moves to another row', () => {
  const DETAIL_PAGES = named(EDIT_PAGES.filter((page) => ['client', 'domain', 'instance'].includes(page.label)))

  // The heading and the delete dialog name the row: under the second row's address they must never name the first.
  it.each(DETAIL_PAGES)('names the first %s no more while the second is loading', async (_label, page) => {
    const detail = (number: number) => page.path(number).replace(/\/edit$/, '')
    stubGraphQL({ [page.query]: [page.answer(1), { pending: true }] })
    const { router } = await renderRoute(detail(1))
    await screen.findByRole('heading', { level: 1, name: NAME(1) })

    router.history.push(detail(2))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(detail(2))
      expect(screen.queryAllByText(NAME(1))).toEqual([])
    })
    expect(screen.queryByRole('button', { name: /^Delete/ })).not.toBeInTheDocument()
  })
})

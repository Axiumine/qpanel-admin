import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { IconPen, IconTrash } from '@/components/ui/icons'
import { DOMAIN_DELETE_UNAVAILABLE, DOMAIN_GONE, DOMAIN_LOAD_UNAVAILABLE } from '@/domains/messages'

import { domainReply, domainsPage, PICKERS } from '../helpers/domains'
import type { GraphQLReplies } from '../helpers/graphql'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectDeleteAnswers, expectIconButton } from '../helpers/icons'
import { renderRoute } from '../helpers/render'

const open = async (replies: GraphQLReplies = {}) => {
  const stub = stubGraphQL({ Domain: domainReply(), ...replies })
  const rendered = await renderRoute('/domains/dom-1')
  await screen.findByRole('heading', { level: 1, name: 'müller.de' })

  return { stub, ...rendered }
}

const lines = () =>
  within(screen.getByRole('region', { name: 'Details' }))
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent])

const confirmDelete = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Delete domain' }))
  fireEvent.click(
    within(await screen.findByRole('alertdialog', { name: 'Delete this domain?' })).getByRole('button', {
      name: 'Delete domain'
    })
  )
}

describe('the domain page', () => {
  it('shows the domain, with its name as a person reads it, inside the shell', async () => {
    const stub = stubGraphQL({ Domain: domainReply() })
    const { container } = await renderRoute('/domains/dom-1')

    expect(await screen.findByRole('heading', { level: 1, name: 'müller.de' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Domains' })).toHaveClass('font-semibold')
    expect(screen.getByText('xn--mller-kva.de')).toBeInTheDocument()
    expect(stub.calls).toHaveLength(1)
    expect(stub.calls[0]).toMatchObject({
      operationName: 'Domain',
      url: ENDPOINT.adminResource,
      authorization: 'Bearer access:tok-1',
      variables: { id: 'dom-1' }
    })
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('link', { name: 'Edit domain' }), 'Edit domain', IconPen)
    expectIconButton(screen.getByRole('button', { name: 'Delete domain' }), 'Delete domain', IconTrash)
  })

  it('lists the lines of the domain', async () => {
    await open()

    expect(lines()).toEqual([
      ['Registrar', 'Registrar 1'],
      ['Client', 'Acme S.r.l.'],
      ['Expires on', '2027-03-15'],
      ['Price', '€120.00 annual'],
      ['Days to pay', '30 days'],
      ['Renews automatically', 'Yes'],
      ['Notes', 'Renew with the hosting.']
    ])
    expect(screen.getByText('Created 2026-11-28. Last changed 2026-11-29.')).toBeInTheDocument()
  })

  it('links the client to its page', async () => {
    await open()

    expect(within(screen.getByRole('region', { name: 'Details' })).getByRole('link', { name: 'Acme S.r.l.' })).toHaveAttribute(
      'href',
      '/clients/cli-1'
    )
  })

  it('says the A-label only for a name that has one different from what it shows', async () => {
    stubGraphQL({ Domain: domainReply({ name: 'example.com', unicodeName: 'example.com' }) })
    await renderRoute('/domains/dom-1')

    await screen.findByRole('heading', { level: 1, name: 'example.com' })
    expect(screen.getAllByText('example.com')).toHaveLength(1)
  })

  it('says what a domain with no notes, no renewal, no terms and a one-off price shows', async () => {
    await open({
      Domain: domainReply({ notes: null, autoRenew: false, paymentTermsDays: 0, priceCents: 5050, invoiceFrequency: 'ONE_OFF' })
    })

    expect(lines()).toEqual([
      ['Registrar', 'Registrar 1'],
      ['Client', 'Acme S.r.l.'],
      ['Expires on', '2027-03-15'],
      ['Price', '€50.50 one-off'],
      ['Days to pay', 'On receipt'],
      ['Renews automatically', 'No'],
      ['Notes', '—']
    ])
  })

  it('says how long the domain has left, in a badge', async () => {
    await open({ Domain: domainReply({ daysToExpiry: -3 }) })

    expect(screen.getByText('Expired 3 days ago')).toHaveClass('bg-danger')
  })

  it('says it is loading until the domain is read', async () => {
    stubGraphQL({ Domain: { pending: true } })
    await renderRoute('/domains/dom-1')

    expect(await screen.findByRole('status')).toHaveTextContent('Loading the domain…')
    expect(screen.getByRole('heading', { level: 1, name: 'Domain' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit domain' })).not.toBeInTheDocument()
  })

  it.each([
    ['a domain that is gone', 'NOT_FOUND', DOMAIN_GONE],
    ['any other refusal', 'INTERNAL', DOMAIN_LOAD_UNAVAILABLE]
  ])('says its own sentence for %s, and shows nothing else', async (_label, code, sentence) => {
    stubGraphQL({ Domain: refusedWithCode(code, 'a message of the service') })
    await renderRoute('/domains/dom-1')

    expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(screen.queryByText('Loading the domain…')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Details' })).not.toBeInTheDocument()
  })

  it('links to the edit form', async () => {
    await open()

    expect(screen.getByRole('link', { name: 'Edit domain' })).toHaveAttribute('href', '/domains/dom-1/edit')
  })

  it('asks the service again each time it is opened', async () => {
    const { stub, router } = await open({ Domains: domainsPage([]), ...PICKERS })

    fireEvent.click(screen.getByRole('link', { name: 'Domains' }))
    await screen.findByRole('table', { name: 'Domains' })
    await router.navigate({ to: '/domains/$id', params: { id: 'dom-1' } })
    await screen.findByRole('heading', { level: 1, name: 'müller.de' })

    expect(stub.calls.filter((call) => call.operationName === 'Domain')).toHaveLength(2)
  })

  describe('deleting', () => {
    it('asks first, says what goes with the domain, and sends nothing when the admin cancels', async () => {
      const { stub } = await open()

      fireEvent.click(screen.getByRole('button', { name: 'Delete domain' }))
      const dialog = await screen.findByRole('alertdialog', { name: 'Delete this domain?' })
      expect(dialog).toHaveTextContent('Deleting this domain also deletes its subdomains and services.')
      expectDeleteAnswers(dialog, 'Delete domain')
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

      await waitFor(() => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      })
      expect(stub.calls.map((call) => call.operationName)).toEqual(['Domain'])
    })

    it('deletes on confirmation and goes back to the list', async () => {
      const { stub, router } = await open({
        DeleteDomain: { data: { deleteDomain: true } },
        Domains: domainsPage([]),
        ...PICKERS
      })

      await confirmDelete()

      await screen.findByRole('table', { name: 'Domains' })
      expect(router.state.location.pathname).toBe('/domains')
      expect(stub.calls[1]).toMatchObject({
        operationName: 'DeleteDomain',
        url: ENDPOINT.adminResource,
        authorization: 'Bearer access:tok-1',
        variables: { id: 'dom-1' }
      })
    })

    it.each([
      ['a domain that is gone', refusedWithCode('NOT_FOUND', 'x'), DOMAIN_GONE],
      ['any other refusal', refusedWithCode('INTERNAL', 'x'), DOMAIN_DELETE_UNAVAILABLE],
      ['a service that cannot be reached', { networkError: 'offline' }, DOMAIN_DELETE_UNAVAILABLE],
      ['an answer that is not true', { data: { deleteDomain: false } }, DOMAIN_DELETE_UNAVAILABLE]
    ])('says its own sentence for %s, and stays on the page', async (_label, reply, sentence) => {
      const { router } = await open({ DeleteDomain: reply })

      await confirmDelete()

      expect(await screen.findByRole('alert')).toHaveTextContent(sentence)
      expect(router.state.location.pathname).toBe('/domains/dom-1')
      expect(screen.getByRole('heading', { level: 1, name: 'müller.de' })).toBeInTheDocument()
    })

    it('drops the sentence of a refusal when the next try works', async () => {
      await open({
        DeleteDomain: [refusedWithCode('INTERNAL', 'x'), { data: { deleteDomain: true } }],
        Domains: domainsPage([]),
        ...PICKERS
      })

      await confirmDelete()
      await screen.findByRole('alert')
      await confirmDelete()

      await screen.findByRole('table', { name: 'Domains' })
    })
  })
})

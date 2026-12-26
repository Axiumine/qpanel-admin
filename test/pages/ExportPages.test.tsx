import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ENDPOINT } from '@/api/endpoints'
import { EXPORT_DONE, EXPORT_FAILED } from '@/components/ui/ExportButton'
import { IconDownload } from '@/components/ui/icons'

import { clientRows, clientsPage } from '../helpers/clients'
import { domainRows, domainsPage, PICKERS } from '../helpers/domains'
import { stubDownloads } from '../helpers/downloads'
import { fill, press, tick } from '../helpers/forms'
import { refusedWithCode, stubGraphQL } from '../helpers/graphql'
import { expectIconButton, expectOff } from '../helpers/icons'
import { renderRoute } from '../helpers/render'
import { pressHeader } from '../helpers/sorting'
import { findToast } from '../helpers/toasts'

const exported = (number: number) => ({
  id: `cli-${String(number)}`,
  legalName: `Exported ${String(number)}`,
  createdAt: '2026-11-28'
})

const exportedDomain = (number: number) => ({
  id: `dom-${String(number)}`,
  name: `d${String(number)}.test`,
  unicodeName: `d${String(number)}.test`,
  registrarName: 'Registrar 1',
  clientName: 'Acme S.r.l.',
  expiresOn: '2027-03-15',
  priceCents: 100,
  invoiceFrequency: 'ANNUAL',
  paymentTermsDays: 30,
  autoRenew: true,
  notes: null
})

/** Opens a filter that searches and chooses the entry of this name. */
const pick = async (label: string, name: string) => {
  fireEvent.click(screen.getByRole('combobox', { name: label }))
  fireEvent.click(await screen.findByRole('option', { name }))
}

const range = (first: number, count: number) => Array.from({ length: count }, (_, index) => first + index)

const exportOf = (calls: readonly { operationName: string; variables: unknown }[], name: string) =>
  calls.filter((call) => call.operationName === name)

const lines = async (blob: Blob | undefined) => ((await blob?.text()) as string).split('\r\n').slice(0, -1)

describe('the export', () => {
  it('says how it ended in these words', () => {
    expect([EXPORT_DONE, EXPORT_FAILED]).toEqual([
      'CSV file saved.',
      'Nothing was exported: the list could not be read. Try again in a moment.'
    ])
  })
})

describe('the export of the clients', () => {
  const open = async (replies: Record<string, unknown>) => {
    const stub = stubGraphQL({ Clients: clientsPage(clientRows(1, 2)), ...replies } as never)
    const downloads = stubDownloads()
    await renderRoute('/clients')
    await screen.findByRole('table', { name: 'Clients' })

    return { stub, downloads, button: screen.getByRole('button', { name: 'Export clients as CSV' }) }
  }

  it('reads every page of the list as it is narrowed and ordered, and saves them as one file', async () => {
    const { stub, downloads, button } = await open({
      ClientExport: [clientsPage(range(1, 100).map(exported), 101), clientsPage([exported(101)], 101)]
    })
    expectIconButton(button, 'Export clients as CSV', IconDownload)
    fill('Search clients', 'exp')
    fireEvent.submit(screen.getByLabelText('Search clients'))
    tick('Show archived')
    await screen.findByRole('table', { name: 'Clients' })
    pressHeader(screen.getByRole('table', { name: 'Clients' }), 'City')

    fireEvent.click(button)
    await findToast(EXPORT_DONE)

    const narrowed = { search: 'exp', sort: [{ field: 'CITY', direction: 'ASC' }], includeArchived: true }
    const calls = exportOf(stub.calls, 'ClientExport')
    expect(calls.map((call) => call.variables)).toStrictEqual([
      { ...narrowed, limit: 100, offset: 0 },
      { ...narrowed, limit: 100, offset: 100 }
    ])
    expect(calls[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    expect(downloads.files).toHaveLength(1)
    expect(downloads.files[0]?.name).toMatch(/^clients-\d{4}-\d{2}-\d{2}\.csv$/u)
    const written = await lines(downloads.files[0]?.blob)
    expect(written).toHaveLength(102)
    expect(written[0]).toContain('"Legal name"')
    expect(written[101]).toContain('"Exported 101"')
  })

  it('reads the list as its columns are filtered too', async () => {
    const { stub, button } = await open({ ClientExport: clientsPage([exported(1)]) })
    fill('Filter City', 'Rome')
    await waitFor(() => {
      expect(exportOf(stub.calls, 'Clients')).toHaveLength(2)
    })

    fireEvent.click(button)
    await findToast(EXPORT_DONE)

    expect(exportOf(stub.calls, 'ClientExport')[0]?.variables).toMatchObject({ filter: { city: 'Rome' } })
  })

  it('asks the service again at each press, though it was asked before', async () => {
    const { stub, downloads, button } = await open({ ClientExport: clientsPage([exported(1)]) })

    fireEvent.click(button)
    await findToast(EXPORT_DONE)
    await waitFor(() => {
      expect(button).toBeEnabled()
    })
    fireEvent.click(button)

    await waitFor(() => {
      expect(downloads.files).toHaveLength(2)
    })
    expect(exportOf(stub.calls, 'ClientExport')).toHaveLength(2)
  })

  it('saves nothing from an answer that has errors beside its rows', async () => {
    const { downloads, button } = await open({
      ClientExport: { ...clientsPage([exported(1)]), ...refusedWithCode('INTERNAL', 'one field failed') }
    })

    fireEvent.click(button)
    await findToast(EXPORT_FAILED, 'error')

    expect(downloads.files).toEqual([])
  })

  it('says only how the last press ended', async () => {
    const { button } = await open({
      ClientExport: [clientsPage([exported(1)]), refusedWithCode('INTERNAL', 'a message of the service')]
    })
    fireEvent.click(button)
    await findToast(EXPORT_DONE)

    fireEvent.click(button)

    await findToast(EXPORT_FAILED, 'error')
  })

  it('stays off while it reads, so that one press is one file', async () => {
    const { button } = await open({ ClientExport: { pending: true } })

    fireEvent.click(button)

    expectOff(button)
  })

  it('saves nothing, and says so, when a page cannot be read', async () => {
    const { downloads, button } = await open({
      ClientExport: [clientsPage(range(1, 100).map(exported), 101), refusedWithCode('INTERNAL', 'a message of the service')]
    })

    fireEvent.click(button)
    await findToast(EXPORT_FAILED, 'error')

    expect(downloads.files).toEqual([])
    expect(screen.queryByText(/a message of the service/)).not.toBeInTheDocument()
    expect(button).toBeEnabled()
  })
})

describe('the export of the domains', () => {
  const open = async (replies: Record<string, unknown>) => {
    const stub = stubGraphQL({ Domains: domainsPage(domainRows(1, 2)), ...PICKERS, ...replies } as never)
    const downloads = stubDownloads()
    await renderRoute('/domains')
    await screen.findByRole('table', { name: 'Domains' })

    return { stub, downloads, button: screen.getByRole('button', { name: 'Export domains as CSV' }) }
  }

  it('reads every page of the list under its filters, and saves them as one file', async () => {
    const { stub, downloads, button } = await open({
      DomainExport: [domainsPage(range(1, 100).map(exportedDomain), 101), domainsPage([exportedDomain(101)], 101)]
    })
    expectIconButton(button, 'Export domains as CSV', IconDownload)
    fill('Search domains', 'd1')
    fireEvent.submit(screen.getByLabelText('Search domains'))
    await pick('Client', 'Beta S.p.A.')
    await pick('Registrar', 'Registrar 3')
    press('30 days')
    await screen.findByRole('table', { name: 'Domains' })
    pressHeader(screen.getByRole('table', { name: 'Domains' }), 'Price')

    fireEvent.click(button)
    await findToast(EXPORT_DONE)

    const narrowed = {
      search: 'd1',
      sort: [{ field: 'PRICE_CENTS', direction: 'ASC' }],
      idClient: 'cli-2',
      idRegistrar: 'reg-3',
      expiringWithinDays: 30
    }
    const calls = exportOf(stub.calls, 'DomainExport')
    expect(calls.map((call) => call.variables)).toStrictEqual([
      { ...narrowed, limit: 100, offset: 0 },
      { ...narrowed, limit: 100, offset: 100 }
    ])
    expect(calls[0]).toMatchObject({ url: ENDPOINT.adminResource, authorization: 'Bearer access:tok-1' })
    expect(downloads.files[0]?.name).toMatch(/^domains-\d{4}-\d{2}-\d{2}\.csv$/u)
    const written = await lines(downloads.files[0]?.blob)
    expect(written).toHaveLength(102)
    expect(written[101]).toContain('"d101.test"')
  })

  it('reads the list as its columns are filtered too', async () => {
    const { stub, button } = await open({ DomainExport: domainsPage([exportedDomain(1)]) })
    fill('Filter Registrar', 'Three')
    await waitFor(() => {
      expect(exportOf(stub.calls, 'Domains')).toHaveLength(2)
    })

    fireEvent.click(button)
    await findToast(EXPORT_DONE)

    expect(exportOf(stub.calls, 'DomainExport')[0]?.variables).toMatchObject({ filter: { registrarName: 'Three' } })
  })

  it('asks the service again at each press, though it was asked before', async () => {
    const { stub, downloads, button } = await open({ DomainExport: domainsPage([exportedDomain(1)]) })

    fireEvent.click(button)
    await findToast(EXPORT_DONE)
    await waitFor(() => {
      expect(button).toBeEnabled()
    })
    fireEvent.click(button)

    await waitFor(() => {
      expect(downloads.files).toHaveLength(2)
    })
    expect(exportOf(stub.calls, 'DomainExport')).toHaveLength(2)
  })

  it('saves nothing from an answer that has errors beside its rows', async () => {
    const { downloads, button } = await open({
      DomainExport: { ...domainsPage([exportedDomain(1)]), ...refusedWithCode('INTERNAL', 'one field failed') }
    })

    fireEvent.click(button)
    await findToast(EXPORT_FAILED, 'error')

    expect(downloads.files).toEqual([])
  })

  it('saves nothing, and says so, when the list cannot be read', async () => {
    const { downloads, button } = await open({ DomainExport: refusedWithCode('INTERNAL', 'a message of the service') })

    fireEvent.click(button)
    await findToast(EXPORT_FAILED, 'error')

    expect(downloads.files).toEqual([])
  })
})

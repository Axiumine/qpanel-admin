import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { ListedService } from '@/components/domains/ServiceTable'
import { ServiceTable } from '@/components/domains/ServiceTable'

import { headerOf, pressHeader, sortableColumns, sortedColumns } from '../../helpers/sorting'

const COLUMNS = ['Name', 'Server', 'Host', 'Port', 'URL', 'Version', 'Repository', 'Price', 'Invoiced', 'Days to pay', 'Notes']

const onServer = (id: string, name: string) => ({ id, name, datacenterName: 'Falkenstein' })

/** Given out of order in every column, and one with nothing but its name. Each of the other three is first, second and third. */
const SERVICES: readonly ListedService[] = [
  {
    id: 'svc-2',
    name: 'bravo',
    server: onServer('srv-2', 'web-2'),
    host: '10.0.0.9',
    port: 443,
    url: 'https://bravo.example.test',
    version: '2.0.0',
    repositoryUrl: 'git@git.example.test:agency/bravo.git',
    priceCents: 550,
    invoiceFrequency: 'MONTHLY',
    paymentTermsDays: 15,
    notes: 'Bravo note'
  },
  { id: 'svc-4', name: 'delta', notes: '' },
  {
    id: 'svc-3',
    name: 'charlie',
    server: onServer('srv-3', 'web-10'),
    host: '10.0.0.10',
    port: 8080,
    url: 'https://charlie.example.test',
    version: '10.0.0',
    repositoryUrl: 'git@git.example.test:agency/charlie.git',
    priceCents: 123456,
    invoiceFrequency: 'ONE_OFF',
    paymentTermsDays: 100,
    notes: 'Charlie note'
  },
  {
    id: 'svc-1',
    name: 'alpha',
    server: onServer('srv-1', 'web-1'),
    host: '10.0.0.2',
    port: 80,
    url: 'https://alpha.example.test',
    version: '1.9',
    repositoryUrl: 'git@git.example.test:agency/alpha.git',
    priceCents: 0,
    invoiceFrequency: 'SEMIANNUAL',
    paymentTermsDays: 0,
    notes: 'Alpha note'
  }
]

const mount = ({
  services = SERVICES,
  editing,
  problem = null,
  shown
}: {
  services?: readonly ListedService[]
  editing?: string
  problem?: { id: string; message: string } | null
  shown?: string
} = {}) =>
  render(
    <ServiceTable
      label="Services of the shop"
      services={services}
      actions={(service) => <button type="button">Edit {service.name}</button>}
      editor={(service) => (service.id === editing ? <p>The form of {service.name}</p> : null)}
      problem={problem}
      detail={(service) => (service.id === shown ? <p>The credentials of {service.name}</p> : null)}
    />
  )

const table = () => screen.getByRole('table', { name: 'Services of the shop' })
/** The lines under the headers and the filters. */
const lines = () => within(table()).getAllByRole('row').slice(2)
const names = () =>
  within(table())
    .getAllByRole('rowheader')
    .map((header) => header.textContent)
const lineOf = (name: string) => within(table()).getByRole('rowheader', { name }).closest('tr') as HTMLElement
/** What each cell of a line says, but for the cell of its buttons. */
const valuesOf = (name: string) => [...lineOf(name).children].slice(0, -1).map((cell) => cell.textContent)

describe('ServiceTable', () => {
  it('has a column for each value of a service, each sorting, and a last one for the buttons, named for a screen reader', () => {
    mount()

    expect(sortableColumns(table())).toEqual(COLUMNS)
    expect(sortedColumns(table())).toEqual([])
    const headers = within(table()).getAllByRole('columnheader')
    expect(headers).toHaveLength(12)
    expect(headers[11]).toHaveTextContent('Actions')
    expect(headers[11]?.querySelector('button')).toBeNull()
  })

  it('writes each value of a service in its column', () => {
    mount()

    expect(valuesOf('alpha')).toEqual([
      'alpha',
      'web-1 (Falkenstein)',
      '10.0.0.2',
      '80',
      'https://alpha.example.test',
      '1.9',
      'git@git.example.test:agency/alpha.git',
      '€0.00',
      'Every six months',
      'On receipt',
      'Alpha note'
    ])
    expect(valuesOf('charlie')).toEqual([
      'charlie',
      'web-10 (Falkenstein)',
      '10.0.0.10',
      '8080',
      'https://charlie.example.test',
      '10.0.0',
      'git@git.example.test:agency/charlie.git',
      '€1,234.56',
      'One-off',
      '100 days',
      'Charlie note'
    ])
    expect(within(lineOf('alpha')).getByText('Alpha note')).toHaveClass('italic')
  })

  it('writes a dash for each value a service does not have, left out or empty', () => {
    mount({ services: [{ id: 'svc-4', name: 'delta' }, ...SERVICES.slice(3), { id: 'svc-5', name: 'echo', notes: '' }] })

    for (const name of ['delta', 'echo']) {
      expect(valuesOf(name)).toEqual([name, ...Array<string>(10).fill('—')])
    }
  })

  it('writes the same dashes for values that are null', () => {
    const nothing = {
      server: null,
      host: null,
      port: null,
      url: null,
      version: null,
      repositoryUrl: null,
      priceCents: null,
      invoiceFrequency: null,
      paymentTermsDays: null,
      notes: null
    }
    mount({ services: [{ id: 'svc-6', name: 'foxtrot', ...nothing }] })

    expect(valuesOf('foxtrot')).toEqual(['foxtrot', ...Array<string>(10).fill('—')])
  })

  it('makes a link, in a new tab, of a web address, and plain text of any other, each cut short with the whole in its tooltip', () => {
    mount()

    const link = within(lineOf('alpha')).getByRole('link', { name: 'https://alpha.example.test' })
    expect(link).toHaveAttribute('href', 'https://alpha.example.test/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAttribute('title', 'https://alpha.example.test')
    expect(link).toHaveClass('block', 'max-w-40', 'truncate', '@3xl:max-w-64')
    const repository = within(lineOf('alpha')).getByText('git@git.example.test:agency/alpha.git')
    expect(repository.closest('a')).toBeNull()
    expect(repository).toHaveClass('block', 'max-w-40', 'truncate', '@3xl:max-w-64')
    expect(within(lineOf('alpha')).getAllByRole('link')).toHaveLength(1)
  })

  it('names each line by its service, and puts its buttons in the last cell', () => {
    mount()

    expect(names()).toEqual(['bravo', 'delta', 'charlie', 'alpha'])
    for (const line of lines()) {
      expect(line.children).toHaveLength(12)
      expect(line.firstElementChild?.tagName).toBe('TH')
      expect(line.firstElementChild).toHaveAttribute('scope', 'row')
      expect([...line.children].slice(1).every((cell) => cell.tagName === 'TD')).toBe(true)
      expect(within(line.lastElementChild as HTMLElement).getByRole('button')).toBeInTheDocument()
    }
    expect(within(lineOf('bravo')).getByRole('button', { name: 'Edit bravo' })).toBeInTheDocument()
  })

  it('sorts by the name, either way', () => {
    mount()

    pressHeader(table(), 'Name')
    expect(names()).toEqual(['alpha', 'bravo', 'charlie', 'delta'])
    expect(sortedColumns(table())).toEqual([['Name', '▲', 'ascending']])
    pressHeader(table(), 'Name')
    expect(names()).toEqual(['delta', 'charlie', 'bravo', 'alpha'])
    expect(headerOf(table(), 'Name')).toHaveAttribute('aria-sort', 'descending')
  })

  // The words of a server and of a frequency, the digit runs of an address, and the numbers as numbers.
  it.each(COLUMNS.slice(1))('sorts by %s, either way, with a service that has none last', (column) => {
    mount()

    pressHeader(table(), column)
    expect(names()).toEqual(['alpha', 'bravo', 'charlie', 'delta'])
    pressHeader(table(), column)
    expect(names()).toEqual(['charlie', 'bravo', 'alpha', 'delta'])
  })

  it('puts a form across the table in the place of its line, and leaves the others', () => {
    mount({ editing: 'svc-3' })

    expect(names()).toEqual(['bravo', 'delta', 'alpha'])
    const cell = screen.getByText('The form of charlie').closest('td') as HTMLElement
    expect(cell).toHaveAttribute('colspan', '12')
    expect(lines()).toHaveLength(4)
    expect(cell.closest('tr')).toBe(lines()[2])
    expect(cell.closest('tr')?.children).toHaveLength(1)
  })

  it('says why an action was refused under the line it was on, across the table', () => {
    mount({ problem: { id: 'svc-4', message: 'It cannot be deleted.' } })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('It cannot be deleted.')
    expect(alert.closest('td')).toHaveAttribute('colspan', '12')
    expect(lines()).toHaveLength(5)
    expect(alert.closest('tr')).toBe(lines()[2])
    expect(lines()[1]).toBe(lineOf('delta'))
  })

  it('says it under the form of a line being edited, too', () => {
    mount({ editing: 'svc-4', problem: { id: 'svc-4', message: 'It cannot be deleted.' } })

    expect(screen.getByText('The form of delta').closest('tr')).toBe(lines()[1])
    expect(screen.getByRole('alert').closest('tr')).toBe(lines()[2])
  })

  it('says nothing of a refusal on a service it does not have', () => {
    mount({ problem: { id: 'svc-9', message: 'It cannot be deleted.' } })

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(lines()).toHaveLength(4)
  })

  it('draws what is shown of a service on a line of its own under it, before what was refused', () => {
    mount({ shown: 'svc-4', problem: { id: 'svc-4', message: 'It cannot be deleted.' } })

    expect(lines()).toHaveLength(6)
    const shown = screen.getByText('The credentials of delta')
    expect(shown.closest('tr')).toBe(lines()[2])
    expect(shown.closest('td')).toHaveAttribute('colspan', '12')
    expect(screen.getByRole('alert').closest('tr')).toBe(lines()[3])
  })

  const type = (name: string, value: string) => {
    fireEvent.change(screen.getByLabelText(`Filter ${name}`), { target: { value } })
  }

  it.each([
    ['Name', 'AR', ['charlie']],
    ['Server', 'web-1', ['charlie', 'alpha']],
    ['Host', '10.0.0.1', ['charlie']],
    ['URL', 'bravo', ['bravo']],
    ['Version', '10.', ['charlie']],
    ['Repository', 'agency/alpha', ['alpha']],
    ['Notes', 'charlie', ['charlie']],
    ['Port min', '443', ['bravo', 'charlie']],
    ['Price min', '5.50', ['bravo', 'charlie']],
    ['Days to pay max', '15', ['bravo', 'alpha']],
    ['Invoiced', 'Monthly', ['bravo']]
  ])('keeps the services that pass the filter %s "%s"', (name, value, kept) => {
    mount()

    type(name, value)

    expect(names()).toEqual(kept)
  })

  it('offers the frequencies the services have, and no filter for the buttons', () => {
    mount()

    expect(
      within(screen.getByLabelText('Filter Invoiced'))
        .getAllByRole('option')
        .map((option) => option.getAttribute('label'))
    ).toEqual(['All', 'Every six months', 'Monthly', 'One-off'])
    expect(screen.queryByLabelText('Filter Actions')).not.toBeInTheDocument()
  })

  it('keeps a line that holds a form, and one with something open under it, whatever is typed', () => {
    mount({ editing: 'svc-4', shown: 'svc-2' })

    type('Name', 'no service has this')

    expect(screen.getByText('The form of delta')).toBeInTheDocument()
    expect(names()).toEqual(['bravo'])
    expect(screen.getByText('The credentials of bravo')).toBeInTheDocument()
  })
})

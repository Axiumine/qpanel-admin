import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { AppDatabaseRow } from '@/components/stats/AppDatabaseGrid'
import { AppDatabaseGrid } from '@/components/stats/AppDatabaseGrid'
import { ENGINES } from '@/instances/engines'
import { ENGINE_WORDS } from '@/instances/words'

import { headerOf, pressHeader, sortableColumns, sortedColumns } from '../../helpers/sorting'
import { rowsOf } from '../../helpers/statsPage'

const NAME = 'Application databases by engine and environment'

const ROWS: readonly AppDatabaseRow[] = [
  { engine: 'MONGODB', environment: 'DEVELOPMENT', databases: 10, users: 1 },
  { engine: 'REDIS', environment: 'DEVELOPMENT', databases: 9, users: 20 },
  { engine: 'MYSQL', environment: 'DEVELOPMENT', databases: 9, users: 3 },
  { engine: 'MONGODB', environment: null, databases: 1, users: 1 },
  { engine: 'POSTGRES', environment: null, databases: 2, users: 1 }
]

const table = () => screen.getByRole('table', { name: NAME })
const engines = () =>
  rowsOf(NAME)
    .slice(1)
    .map((cells) => cells[0])

describe('AppDatabaseGrid', () => {
  it('lists the engines as they are given, with every column sortable', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    expect(engines()).toEqual(['MongoDB', 'Redis', 'PostgreSQL', 'MySQL', 'Neo4j', 'Qdrant'])
    expect(sortableColumns(table())).toEqual(['Engine', 'Development', 'Testing', 'Staging', 'Production', 'Shared'])
    expect(sortedColumns(table())).toEqual([])
    expect(headerOf(table(), 'Engine')).toMatchSnapshot()
  })

  it('draws every cell alike, closer in a narrow grid, with the figures unbroken', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    expect(table().parentElement).toHaveClass('@container', 'overflow-x-auto')
    for (const header of within(table()).getAllByRole('columnheader')) expect(header).toHaveClass('px-2', 'font-semibold')
    for (const header of within(table()).getAllByRole('rowheader')) expect(header).toHaveClass('px-2', 'font-medium')
    const figures = within(table())
      .getAllByRole('cell')
      .filter((cell) => cell.closest('tbody') !== null)
    expect(figures).toHaveLength(30)
    for (const cell of figures) expect(cell).toHaveClass('px-2', 'whitespace-nowrap')
  })

  it('sorts by the name of the engine', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    pressHeader(table(), 'Engine')
    expect(engines()).toEqual(['MongoDB', 'MySQL', 'Neo4j', 'PostgreSQL', 'Qdrant', 'Redis'])
    pressHeader(table(), 'Engine')
    expect(engines()).toEqual(['Redis', 'Qdrant', 'PostgreSQL', 'Neo4j', 'MySQL', 'MongoDB'])
    expect(sortedColumns(table())).toEqual([['Engine', '▼', 'descending']])
  })

  it('sorts a column of figures by databases and then users, as numbers, with an engine without a row last', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    pressHeader(table(), 'Development')
    expect(engines()).toEqual(['MySQL', 'Redis', 'MongoDB', 'PostgreSQL', 'Neo4j', 'Qdrant'])
    pressHeader(table(), 'Development')
    expect(engines()).toEqual(['MongoDB', 'Redis', 'MySQL', 'PostgreSQL', 'Neo4j', 'Qdrant'])
    expect(sortedColumns(table())).toEqual([['Development', '▼', 'descending']])
  })

  it('sorts the shared column on its own', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    pressHeader(table(), 'Shared')

    expect(engines()).toEqual(['MongoDB', 'PostgreSQL', 'Redis', 'MySQL', 'Neo4j', 'Qdrant'])
    expect(sortedColumns(table())).toEqual([['Shared', '▲', 'ascending']])
  })

  it('takes a second column for the engines the first leaves equal', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    pressHeader(table(), 'Testing')
    pressHeader(table(), 'Engine', true)

    expect(engines()).toEqual(['MongoDB', 'MySQL', 'Neo4j', 'PostgreSQL', 'Qdrant', 'Redis'])
    expect(sortedColumns(table())).toEqual([
      ['Engine', '▲2', null],
      ['Testing', '▲1', 'ascending']
    ])
  })

  it('shows the figures of each engine beside its name wherever the sort puts it', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={['MONGODB', 'REDIS']} />)

    pressHeader(table(), 'Development')

    expect(rowsOf(NAME).slice(1)).toEqual([
      ['Redis', '9 / 20', '—', '—', '—', '—'],
      ['MongoDB', '10 / 1', '—', '—', '—', '1 / 1']
    ])
  })

  it('speaks of collections and API keys in the caption of a Qdrant grid', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={['QDRANT']} words={ENGINE_WORDS.QDRANT} />)

    expect(table().querySelector('caption')).toHaveTextContent(
      'Collections / API keys. Shared: instances that serve more than one environment. A filter counts the collections.'
    )
  })

  const type = (name: string, value: string) => {
    fireEvent.change(screen.getByLabelText(`Filter ${name}`), { target: { value } })
  }

  it('keeps the engine that is chosen', () => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    type('Engine', 'Redis')

    expect(engines()).toEqual(['Redis'])
  })

  it.each([
    ['Development min', '10', ['MongoDB']],
    ['Development max', '9', ['Redis', 'MySQL']],
    ['Shared min', '2', ['PostgreSQL']],
    ['Testing min', '0', []]
  ])('counts the databases for the filter %s "%s", with an engine without a figure left out', (name, value, kept) => {
    render(<AppDatabaseGrid rows={ROWS} engines={ENGINES} />)

    type(name, value)

    expect(engines()).toEqual(kept)
  })
})

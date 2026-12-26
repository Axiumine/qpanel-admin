import { describe, expect, it } from 'vitest'

import type { ColumnFilter, ListFilters } from '@/lists/filters'
import {
  choicesOf,
  DATE_FILTER,
  FILTER_TEXT_MAX,
  MONEY_FILTER,
  NUMBER_FILTER,
  rangeOf,
  rowPasses,
  TEXT_FILTER,
  textOf,
  toFilterInput
} from '@/lists/filters'

interface Input {
  readonly word?: string
  readonly pick?: boolean | string
  readonly days?: { readonly from: string | null; readonly to: string | null }
  readonly count?: { readonly min: number | null; readonly max: number | null }
  readonly price?: { readonly min: number | null; readonly max: number | null }
}

const FILTERS: ListFilters<Input> = {
  a: { ...TEXT_FILTER, field: 'word' },
  b: {
    kind: 'choice',
    field: 'pick',
    options: [
      { value: 'yes', label: 'Yes', input: true },
      { value: 'no', label: 'No', input: false },
      { value: 'RAW', label: 'Raw' }
    ]
  },
  c: { ...DATE_FILTER, field: 'days' },
  d: { ...NUMBER_FILTER, field: 'count' },
  e: { ...MONEY_FILTER, field: 'price' }
}

const range = (from: string, to = '') => ({ from, to })

describe('the kinds of filter', () => {
  it('are these', () => {
    expect([TEXT_FILTER, DATE_FILTER, NUMBER_FILTER, MONEY_FILTER]).toStrictEqual([
      { kind: 'text' },
      { kind: 'date' },
      { kind: 'number' },
      { kind: 'number', money: true }
    ])
    expect(FILTER_TEXT_MAX).toBe(200)
  })

  it('read a value as a text or as a range, each blank while there is none', () => {
    expect(textOf('a')).toBe('a')
    expect(textOf(undefined)).toBe('')
    expect(textOf(range('1'))).toBe('')
    expect(rangeOf(range('1', '2'))).toEqual(range('1', '2'))
    expect(rangeOf(undefined)).toEqual(range('', ''))
    expect(rangeOf('a')).toEqual(range('', ''))
  })
})

describe('toFilterInput', () => {
  it.each([
    ['nothing typed', {}],
    ['a blank text', { a: '   ' }],
    ['no choice', { b: '' }],
    ['a choice the column does not have', { b: 'perhaps' }],
    ['blank ranges', { c: range(''), d: range(''), e: range('') }],
    ['a column with no filter', { z: 'x' }]
  ])('is nothing for %s', (_label, values) => {
    expect(toFilterInput(FILTERS, values)).toBeUndefined()
  })

  it('trims a text and says each choice as the service takes it', () => {
    expect(toFilterInput(FILTERS, { a: ' acme ' })).toStrictEqual({ word: 'acme' })
    expect(toFilterInput(FILTERS, { b: 'yes' })).toStrictEqual({ pick: true })
    expect(toFilterInput(FILTERS, { b: 'no' })).toStrictEqual({ pick: false })
    expect(toFilterInput(FILTERS, { b: 'RAW' })).toStrictEqual({ pick: 'RAW' })
  })

  it.each([
    ['both ends', range('2026-01-01', '2026-12-31'), { from: '2026-01-01', to: '2026-12-31' }],
    ['a first day alone', range('2026-01-01'), { from: '2026-01-01', to: null }],
    ['a last day alone', range('', '2026-12-31'), { from: null, to: '2026-12-31' }]
  ])('takes a range of days with %s', (_label, value, days) => {
    expect(toFilterInput(FILTERS, { c: value })).toStrictEqual({ days })
  })

  it.each(['0002-01-01', '0202-01-01', '12026-01-01', '2026-01-011', '2026-1-01', '2026-01-1', 'today'])(
    'leaves out the date %s, which is not one yet',
    (text) => {
      expect(toFilterInput(FILTERS, { c: range(text, text) })).toBeUndefined()
    }
  )

  it.each([
    ['0', 0],
    ['-3', -3],
    ['2147483647', 2_147_483_647],
    ['-2147483647', -2_147_483_647]
  ])('takes the number %s', (text, number) => {
    expect(toFilterInput(FILTERS, { d: range(text) })).toStrictEqual({ count: { min: number, max: null } })
    expect(toFilterInput(FILTERS, { d: range('', text) })).toStrictEqual({ count: { min: null, max: number } })
  })

  it.each(['2147483648', '-2147483648', '1.5', '1e3', 'a1', '1a', '-'])('leaves out %s, which is not a whole number', (text) => {
    expect(toFilterInput(FILTERS, { d: range(text, text) })).toBeUndefined()
  })

  it('takes a price typed in euros as cents', () => {
    expect(toFilterInput(FILTERS, { e: range('12.5', '100') })).toStrictEqual({ price: { min: 1250, max: 10_000 } })
  })

  it('puts every column together', () => {
    expect(toFilterInput(FILTERS, { a: 'x', d: range('1') })).toStrictEqual({ word: 'x', count: { min: 1, max: null } })
  })
})

describe('rowPasses', () => {
  it.each([
    ['text', 'Main Server', 'main', true],
    ['text', 'Main Server', ' SERVER ', true],
    ['text', 'Main Server', 'db', false],
    ['text', 8080, '80', true],
    ['text', null, 'a', false],
    ['text', null, ' ', true],
    ['choice', 'Set', 'Set', true],
    ['choice', 'Not set', 'Set', false],
    ['choice', null, 'null', false],
    ['choice', null, '', true],
    ['choice', 'Set', '', true]
  ] as const)('by %s, keeps %s for "%s": %s', (kind, value, typed, passes) => {
    expect(rowPasses(kind, value, typed)).toBe(passes)
  })

  it('keeps every row while nothing is typed', () => {
    for (const kind of ['text', 'choice', 'number', 'money'] as const) {
      expect(rowPasses(kind, null, undefined), kind).toBe(true)
    }
  })

  it.each([
    [5, range('5'), true],
    [4, range('5'), false],
    [5, range('', '5'), true],
    [6, range('', '5'), false],
    [5, range('4', '6'), true],
    [null, range('0'), false],
    [null, range('', '0'), false],
    [null, range(''), true],
    [null, range('a'), true]
  ])('keeps %s inside %j: %s', (value, typed, passes) => {
    expect(rowPasses('number', value, typed)).toBe(passes)
  })

  it('compares money in cents, typed in euros', () => {
    expect(rowPasses('money', 1250, range('12.50', '12.50'))).toBe(true)
    expect(rowPasses('money', 1249, range('12.50'))).toBe(false)
    expect(rowPasses('money', 1251, range('', '12.50'))).toBe(false)
  })
})

describe('choicesOf', () => {
  const options = (filter: ColumnFilter) => (filter.kind === 'choice' ? filter.options : [])

  it('is each value of the rows once, in order, numbers as numbers, with no entry for none', () => {
    expect(options(choicesOf(['pg10', 'pg9', null, 'pg10', ''], ''))).toStrictEqual([
      { value: 'pg9', label: 'pg9' },
      { value: 'pg10', label: 'pg10' }
    ])
  })

  it('keeps the chosen value when no row holds it any more', () => {
    expect(options(choicesOf(['b'], 'a')).map((option) => option.value)).toStrictEqual(['a', 'b'])
  })
})

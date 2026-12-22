import { describe, expect, it } from 'vitest'

import { csvCell, toCsv } from '@/export/csv'

describe('csvCell', () => {
  it.each([
    ['plain text', 'Acme S.r.l.', '"Acme S.r.l."'],
    ['nothing', '', '""'],
    ['a comma', 'Rossi, Mario', '"Rossi, Mario"'],
    ['quotes, doubled', 'the "best" one "ever"', '"the ""best"" one ""ever"""'],
    ['line breaks, kept', 'one\r\ntwo', '"one\r\ntwo"'],
    ['a sign in the middle', 'a=b+c-d@e', '"a=b+c-d@e"'],
    ['a space before a sign', ' =1', '" =1"']
  ])('quotes %s', (_label, text, cell) => {
    expect(csvCell(text)).toBe(cell)
  })

  it.each([
    ['=', '=HYPERLINK("x")', '"\'=HYPERLINK(""x"")"'],
    ['+', '+39 06 1234', '"\'+39 06 1234"'],
    ['-', '-2+3', '"\'-2+3"'],
    ['@', '@SUM(A1)', '"\'@SUM(A1)"'],
    ['a tab', '\tx', '"\'\tx"'],
    ['a carriage return', '\rx', '"\'\rx"'],
    ['a full width =', '＝1', '"\'＝1"'],
    ['a full width +', '＋1', '"\'＋1"'],
    ['a full width -', '－1', '"\'－1"'],
    ['a full width @', '＠a', '"\'＠a"']
  ])('makes a cell that starts with %s text, not a formula', (_label, text, cell) => {
    expect(csvCell(text)).toBe(cell)
  })

  it.each([
    ['a semicolon', 'a;=1', '"a;\'=1"'],
    ['a tab', 'a\t=1', '"a\t\'=1"'],
    ['a line feed', 'a\n=1', '"a\n\'=1"'],
    ['a carriage return', 'a\r=1', '"a\r\'=1"']
  ])('does the same after %s, where a spreadsheet may start a new cell', (_label, text, cell) => {
    expect(csvCell(text)).toBe(cell)
  })

  it.each([
    ['one quote', 'x;"=1', '"x;""\'=1"'],
    ['two quotes', 'x\n""+1', '"x\n""""\'+1"'],
    ['a quote at the start', '"@a', '"""\'@a"']
  ])('does it past %s, which a spreadsheet drops as it opens the cell', (_label, text, cell) => {
    expect(csvCell(text)).toBe(cell)
  })

  it('does it at every such place', () => {
    expect(csvCell('=1;=2;+3')).toBe("\"'=1;'=2;'+3\"")
  })
})

describe('toCsv', () => {
  it('writes a byte order mark, then the header and each row, every line ended by CRLF', () => {
    expect(
      toCsv(
        ['A', 'B'],
        [
          ['1', 'x,y'],
          ['', '=2']
        ]
      )
    ).toBe('\uFEFF"A","B"\r\n"1","x,y"\r\n"","\'=2"\r\n')
  })

  it('writes the header alone when there is no row', () => {
    expect(toCsv(['A'], [])).toBe('\uFEFF"A"\r\n')
  })
})

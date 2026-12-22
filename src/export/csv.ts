/**
 * CSV as a spreadsheet reads it (RFC 4180): every cell quoted, a quote doubled, rows ended by CRLF, and a byte order mark in front so
 * that the text is read as UTF-8.
 *
 * ⚠️ A cell that starts with `=`, `+`, `-`, `@`, a tab or a carriage return (or the full width form of the first four) is run as a
 * formula by a spreadsheet, so it gets an apostrophe in front, which makes it text. The same goes after a `;`, a tab or a line break
 * inside a cell, quotes in between or not: a spreadsheet whose list separator is one of them may start a new cell there.
 */
const FORMULA_STARTS = /(?<=(?:^|[;\t\r\n])"*)(?=[=+\-@\t\r＝＋－＠])/gu

export const csvCell = (text: string): string => `"${text.replace(FORMULA_STARTS, "'").replaceAll('"', '""')}"`

const line = (cells: readonly string[]): string => `${cells.map(csvCell).join(',')}\r\n`

export const toCsv = (header: readonly string[], rows: readonly (readonly string[])[]): string =>
  `\uFEFF${[header, ...rows].map(line).join('')}`

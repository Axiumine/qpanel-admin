import { csvFileName, downloadCsv } from '@/export/download'
import type { Page } from '@/export/readAll'
import { readAll } from '@/export/readAll'

/** What a query answered, or nothing when it has errors: rows beside errors would save blanks where a field failed. */
export const wholeAnswer = <Data>(result: { readonly error?: unknown; readonly data?: Data | undefined }): Data | undefined =>
  result.error === undefined ? result.data : undefined

/**
 * Reads every page of a list (`read`) and saves it as a CSV file named after `subject`. `false`, and no file, when a page cannot be
 * read.
 */
export const saveCsv = async <Item>(
  subject: string,
  read: (paging: { limit: number; offset: number }) => Promise<Page<Item> | undefined>,
  toCsv: (rows: readonly Item[]) => string
): Promise<boolean> => {
  const rows = await readAll(read)

  if (rows === undefined) return false

  downloadCsv(csvFileName(subject), toCsv(rows))
  return true
}

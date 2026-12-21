/** The most rows the service answers in one page. */
export const EXPORT_PAGE_SIZE = 100

export interface Page<Item> {
  readonly items: readonly Item[]
  readonly total: number
}

/**
 * Every row of a list, read a page at a time, or `undefined` as soon as a page cannot be read: half a list saved as if it were all of
 * it would mislead.
 */
export const readAll = async <Item>(
  read: (paging: { limit: number; offset: number }) => Promise<Page<Item> | undefined>
): Promise<readonly Item[] | undefined> => {
  const rows: Item[] = []

  for (;;) {
    const page = await read({ limit: EXPORT_PAGE_SIZE, offset: rows.length })

    if (page === undefined) return undefined

    rows.push(...page.items)

    if (page.items.length === 0 || rows.length >= page.total) return rows
  }
}

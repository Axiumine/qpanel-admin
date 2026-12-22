import { describe, expect, it, vi } from 'vitest'

import { saveCsv, wholeAnswer } from '@/export/saveCsv'

import { textOfBlob } from '../helpers/clipboard'
import { stubDownloads } from '../helpers/downloads'

describe('wholeAnswer', () => {
  it('is the data of an answer without errors, and nothing of one with errors', () => {
    expect(wholeAnswer({ data: 'rows' })).toBe('rows')
    expect(wholeAnswer({ data: 'rows', error: undefined })).toBe('rows')
    expect(wholeAnswer({ data: 'rows', error: new Error('refused') })).toBeUndefined()
  })
})

describe('saveCsv', () => {
  it('reads every page, saves the file named after its subject, and says so', async () => {
    const { files } = stubDownloads()
    const read = vi.fn(({ offset }: { offset: number }) => Promise.resolve({ items: [String(offset)], total: 2 }))

    await expect(saveCsv('things', read, (rows) => rows.join(';'))).resolves.toBe(true)

    expect(files.map((file) => file.name)).toEqual([expect.stringMatching(/^things-\d{4}-\d{2}-\d{2}\.csv$/)])
    await expect(textOfBlob(files[0]!.blob)).resolves.toBe('0;1')
  })

  it('saves nothing and says so when a page cannot be read', async () => {
    const { files } = stubDownloads()
    const toCsv = vi.fn(() => '')

    await expect(saveCsv('things', () => Promise.resolve(undefined), toCsv)).resolves.toBe(false)

    expect(files).toEqual([])
    expect(toCsv).not.toHaveBeenCalled()
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'

import { csvFileName, downloadCsv } from '@/export/download'

import { stubDownloads } from '../helpers/downloads'

afterEach(() => {
  vi.useRealTimers()
})

describe('downloadCsv', () => {
  it('saves the text as a CSV file of that name, and gives its address back once the download has started', async () => {
    vi.useFakeTimers()
    const downloads = stubDownloads()

    downloadCsv('clients.csv', 'a,b\r\n')

    expect(downloads.files).toHaveLength(1)
    expect(downloads.files[0]?.name).toBe('clients.csv')
    expect(downloads.files[0]?.blob.type).toBe('text/csv;charset=utf-8')
    expect(downloads.revoked).toEqual([])
    vi.runAllTimers()
    expect(downloads.revoked).toEqual([downloads.files[0]?.address])
    vi.useRealTimers()
    await expect(downloads.files[0]?.blob.text()).resolves.toBe('a,b\r\n')
  })
})

describe('csvFileName', () => {
  it('names the subject and the UTC day', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-21T23:30:00.000Z'))

    expect(csvFileName('domains')).toBe('domains-2026-12-21.csv')
  })
})

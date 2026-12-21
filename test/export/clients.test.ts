import { describe, expect, it } from 'vitest'

import { CLIENT_FIELD_GROUPS } from '@/clients/fields'
import { clientsCsv } from '@/export/clients'

const rows = (csv: string) => csv.slice(1).split('\r\n').slice(0, -1)

describe('clientsCsv', () => {
  it('heads a column for every field of a client, then when it was archived and made', () => {
    const [header] = rows(clientsCsv([]))
    const labels = CLIENT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => field.label))

    expect(header).toBe([...labels, 'Archived on', 'Created on'].map((label) => `"${label}"`).join(','))
  })

  it('writes each field in its column, an empty cell for one the client has none of, and the days of the timestamps', () => {
    const fields = CLIENT_FIELD_GROUPS.flatMap((group) => group.fields.map((field) => field.name))
    const full = Object.fromEntries(fields.map((name) => [name, `v-${name}`]))
    const [, first, second] = rows(
      clientsCsv([
        { ...full, archivedAt: '2026-12-01T10:00:00.000Z', createdAt: '2026-11-28T09:30:00.000Z' },
        { legalName: 'Beta', vatNumber: null, createdAt: '2026-11-29T23:59:59.000Z' }
      ])
    )

    expect(first).toBe([...fields.map((name) => `v-${name}`), '2026-12-01', '2026-11-28'].map((cell) => `"${cell}"`).join(','))
    expect(second).toBe(['Beta', ...fields.slice(1).map(() => ''), '', '2026-11-29'].map((cell) => `"${cell}"`).join(','))
  })
})

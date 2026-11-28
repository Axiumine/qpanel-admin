import { describe, expect, it } from 'vitest'

import { AUDIT_ENTITY_ID_MAX, AUDIT_ENTITY_TYPE_MAX, EMPTY_AUDIT_DRAFT, isReversedRange, toAuditFilter } from '@/audit/filter'

const draft = (changes: Partial<typeof EMPTY_AUDIT_DRAFT>) => ({ ...EMPTY_AUDIT_DRAFT, ...changes })

describe('the caps of the entity filters', () => {
  it("are the service's", () => {
    expect([AUDIT_ENTITY_TYPE_MAX, AUDIT_ENTITY_ID_MAX]).toEqual([64, 128])
  })
})

describe('isReversedRange', () => {
  it.each([
    ['no day', '', '', false],
    ['a first day only', '2026-11-02', '', false],
    ['a last day only', '', '2026-11-02', false],
    ['the same day twice', '2026-11-02', '2026-11-02', false],
    ['days in order', '2026-11-02', '2026-11-03', false],
    ['a first day after the last', '2026-11-03', '2026-11-02', true]
  ])('answers for %s', (_label, from, to, reversed) => {
    expect(isReversedRange(draft({ from, to }))).toBe(reversed)
  })
})

describe('toAuditFilter', () => {
  it('filters nothing for an empty form', () => {
    expect(toAuditFilter(EMPTY_AUDIT_DRAFT)).toEqual({ actions: [], entityType: null, entityId: null, from: null, to: null })
  })

  it('trims the texts, and keeps the actions and the days', () => {
    const filter = toAuditFilter({
      actions: ['login_failed', 'admin_setup'],
      entityType: '  admin ',
      entityId: ' 1 ',
      from: '2026-11-01',
      to: '2026-11-30'
    })

    expect(filter).toEqual({
      actions: ['login_failed', 'admin_setup'],
      entityType: 'admin',
      entityId: '1',
      from: '2026-11-01',
      to: '2026-11-30'
    })
  })

  it('reads a text of spaces as none', () => {
    expect(toAuditFilter(draft({ entityType: '   ', entityId: ' ' }))).toMatchObject({ entityType: null, entityId: null })
  })
})

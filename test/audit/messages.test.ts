import { describe, expect, it } from 'vitest'

import { AUDIT_ACTIONS_UNAVAILABLE, AUDIT_LOAD_UNAVAILABLE, AUDIT_RANGE_REVERSED } from '@/audit/messages'

describe('the sentences of the audit log page', () => {
  it('are these', () => {
    expect([AUDIT_LOAD_UNAVAILABLE, AUDIT_ACTIONS_UNAVAILABLE, AUDIT_RANGE_REVERSED]).toEqual([
      'Could not load the audit log. Try again in a moment.',
      'Could not load the list of actions. Try again in a moment.',
      'The first day cannot be after the last day.'
    ])
  })
})

/** An event as `auditEvents` answers it. */
export const auditEvent = (number: number, overrides: Record<string, unknown> = {}) => ({
  id: String(number),
  occurredAt: `2026-11-28T09:30:${String(number % 60).padStart(2, '0')}.000Z`,
  action: 'login_succeeded',
  entityType: 'admin',
  entityId: '1',
  ip: `192.0.2.${String(number)}`,
  userAgent: `Browser ${String(number)}`,
  detail: { rememberMe: false },
  ...overrides
})

/** The answer of `auditEvents`: a page of rows and how many match in all. */
export const auditPage = (items: readonly unknown[], total = items.length) => ({
  data: { auditEvents: { total, items } }
})

/** `n` events numbered downwards from `first`, as the log lists them: newest first. */
export const auditEvents = (first: number, count: number) =>
  Array.from({ length: count }, (_, index) => auditEvent(first - index))

/** The answer of `auditActions`. */
export const auditActions = (...actions: readonly string[]) => ({
  data: { auditActions: actions.length === 0 ? ['admin_setup', 'login_failed', 'login_succeeded', 'secret_revealed'] : actions }
})

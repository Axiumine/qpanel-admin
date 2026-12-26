import { screen, waitFor, within } from '@testing-library/react'
import { expect } from 'vitest'

import type { ToastTone } from '@/lib/toasts'

/** What one toast says, and its tone. */
export type ShownToast = readonly [message: string, tone: ToastTone]

const TOASTS_REGION = 'Notifications (F8)'

/** The `name` of a query for the regions of a page: every one but the toasts', which every route has. */
export const notToasts = (name: string) => name !== TOASTS_REGION

/** The toasts on the screen, oldest first: needs a `ToastProvider`, which every route has. */
export const toastItems = (): HTMLElement[] =>
  within(screen.getByRole('region', { name: TOASTS_REGION })).queryAllByRole('listitem')

/** What the toasts say and how they are drawn (an error is in the danger colour), oldest first. */
export const shownToasts = (): ShownToast[] =>
  toastItems().map((item) => [item.textContent, item.classList.contains('border-danger') ? 'error' : 'notice'])

/** Waits until the one toast on the screen says this, in this tone. */
export const findToast = async (message: string, tone: ToastTone = 'notice') => {
  await waitFor(() => {
    expect(shownToasts()).toStrictEqual([[message, tone]])
  })
}

/** Waits until something has been said, whatever it is: for a test that is about what happened by then. */
export const findAnyToast = async () => {
  await waitFor(() => {
    expect(toastItems()).toHaveLength(1)
  })
}

/** Waits until an error toast says this, whatever else has been said. */
export const findErrorToast = async (message: string) => {
  await waitFor(() => {
    expect(shownToasts()).toContainEqual([message, 'error'])
  })
}

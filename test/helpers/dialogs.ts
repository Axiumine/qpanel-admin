import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect } from 'vitest'

import { expectDeleteAnswers } from './icons'

/** Checks the two answers of an open delete confirm, the second one named `confirm`, takes the first and waits until it is gone. */
export const cancelDeletion = async (dialog: HTMLElement, confirm: string) => {
  expectDeleteAnswers(dialog, confirm)
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel deletion' }))

  await waitFor(() => {
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })
}

import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactElement } from 'react'

import { Button } from '@/components/ui/Button'

interface ConfirmDialogProps {
  /** The one element that opens the dialog, rendered as it is: a button that is disabled cannot open it. */
  trigger: ReactElement
  title: string
  description: string
  confirmLabel: string
  /** Runs when the admin confirms, after the dialog has closed. Cancelling, Escape and a click outside run nothing. */
  onConfirm: () => void
}

/**
 * Asks before an action nobody can take back, with Radix's `AlertDialog`: the one dialog that a click outside does not
 * dismiss, and that puts focus on "Cancel", so that Enter pressed without reading cannot confirm. It traps focus,
 * hides the page from a screen reader while it is open, and gives focus back to the trigger when it closes.
 *
 * The dialog is a portal, so it lives at the end of `<body>` and not inside whatever renders it.
 */
export const ConfirmDialog = ({ trigger, title, description, confirmLabel, onConfirm }: ConfirmDialogProps) => (
  <AlertDialog.Root>
    <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
    <AlertDialog.Portal>
      <AlertDialog.Overlay className="fixed inset-0 bg-ink/40" />
      <AlertDialog.Content className="fixed top-1/2 left-1/2 w-[calc(100%-3rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-box border border-line bg-surface p-6 shadow-lg">
        <AlertDialog.Title className="text-lg font-semibold">{title}</AlertDialog.Title>
        <AlertDialog.Description className="mt-2 text-sm text-ink-muted">{description}</AlertDialog.Description>
        <div className="mt-6 flex justify-end gap-3">
          <AlertDialog.Cancel asChild>
            <Button variant="ghost">Cancel</Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action asChild>
            <Button onClick={onConfirm}>{confirmLabel}</Button>
          </AlertDialog.Action>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Portal>
  </AlertDialog.Root>
)

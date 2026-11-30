import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactElement, ReactNode } from 'react'
import { useRef, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'

interface ConfirmDialogProps {
  /** The one element that opens the dialog, rendered as it is: a button that is disabled cannot open it. */
  trigger: ReactElement
  title: string
  description: string
  /** The word on the button that confirms, beside its icon ("Delete"). */
  confirmText: string
  /** The name of that button: the action and its object ("Delete account"). It starts with the word it shows. */
  confirmLabel: string
  /** The icon of that button. */
  confirmIcon: ReactNode
  /** Whether the confirmed action destroys something, which is what makes its button red. Said `false` where it only ends something. */
  destroys?: boolean
  /** The name and the tooltip of the cross that closes the dialog: what it calls off ("Cancel deletion"). */
  cancelLabel: string
  /** Runs when the admin confirms, after the dialog has closed. Cancelling, Escape and a click outside run nothing. */
  onConfirm: () => void
}

/**
 * Asks before an action nobody can take back, with Radix's `AlertDialog`: the one dialog that a click outside does not
 * dismiss, and that puts focus on the way out, so that Enter pressed without reading cannot confirm. It traps focus,
 * hides the page from a screen reader while it is open, and gives focus back to the trigger when it closes.
 *
 * As every popup of the app: the way out is a cross at the top right corner, and the one button below it says what it does,
 * with its icon and a word. There is no other cancel button.
 *
 * The dialog is a portal, so it lives at the end of `<body>` and not inside whatever renders it.
 */
export const ConfirmDialog = ({
  trigger,
  title,
  description,
  confirmText,
  confirmLabel,
  confirmIcon,
  destroys = true,
  cancelLabel,
  onConfirm
}: ConfirmDialogProps) => {
  const [open, setOpen] = useState(false)
  /** Set until the opening dialog has handed focus to its cross, which then keeps its tooltip to itself: nobody asked what it does. */
  const opening = useRef<boolean>(undefined)

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 bg-ink/40" />
        <AlertDialog.Content
          className="fixed top-1/2 left-1/2 w-[calc(100%-3rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-box border border-line bg-surface p-6 shadow-lg"
          // Runs just before Radix moves focus to the cross.
          onOpenAutoFocus={() => {
            opening.current = true
          }}
          // The tooltip of the focused button is the topmost layer, so Radix gives it the Escape and the dialog none: this closes
          // the dialog on that same key.
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false)
          }}
        >
          {/* First in the dialog, so that it comes first with the keyboard too. */}
          <div className="absolute top-2 right-2">
            <AlertDialog.Cancel asChild>
              <IconButton
                variant="bare"
                label={cancelLabel}
                // A prevented focus opens no tooltip: the tooltip's own handler comes after this one and stands back.
                onFocus={(event) => {
                  if (opening.current) event.preventDefault()
                  opening.current = false
                }}
              >
                <IconX />
              </IconButton>
            </AlertDialog.Cancel>
          </div>
          {/* The padding keeps a long title clear of the cross. */}
          <AlertDialog.Title className="pr-8 text-lg font-semibold">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-ink-muted">{description}</AlertDialog.Description>
          <div className="mt-6 flex justify-end">
            <AlertDialog.Action asChild>
              <Button variant={destroys ? 'destructive' : 'primary'} aria-label={confirmLabel} onClick={onConfirm}>
                {confirmIcon}
                {confirmText}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

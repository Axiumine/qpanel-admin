import * as RadixToast from '@radix-ui/react-toast'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { createPortal } from 'react-dom'

import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import type { ToastContent, Toasts, ToastTone } from '@/lib/toasts'
import { TOAST_MS, ToastContext } from '@/lib/toasts'

interface Shown extends ToastContent {
  readonly id: number
  /** The channel it holds: see `ToastContent.channel`. */
  readonly place: string | undefined
}

const TONE_CLASS: Readonly<Record<ToastTone, string>> = { notice: 'border-line text-ink', error: 'border-danger text-danger' }

/**
 * The app's toasts (`useToasts`), with Radix Toast: one list in the lower right corner, drawn at the end of `<body>`, above every page,
 * signed in or not. Its close button is a cross at its top right corner, as on every popup. A screen reader is told of each as it
 * appears; an error is an `alert` besides, read out at once. A notice goes by itself (`TOAST_MS`), an error stays. Both go by their
 * close button, by a swipe to the right or by Escape, which closes the newest one, or the one the keyboard is on (F8 takes the
 * keyboard to the list). The clock stops while the pointer or the keyboard is on the list. Toasts live in this component's state
 * alone: a full page load, such as a sign-out, drops them.
 */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [shown, setShown] = useState<readonly Shown[]>([])
  // Made once, so that an effect may depend on the functions and every id is new.
  const [toasts] = useState<Toasts>(() => {
    let last = 0

    return {
      show: (content) => {
        // Stryker disable next-line AssignmentOperator: equivalent, ids counted down are as new, and as far from 0, as ids counted up
        last += 1
        const id = last
        const place = content.channel ?? (content.tone === 'error' ? content.message : undefined)
        const stays = (toast: Shown) => place === undefined || toast.place !== place
        setShown((all) => [...all.filter(stays), { ...content, id, place }])

        return id
      },
      dismiss: (id) => {
        setShown((all) => all.filter((toast) => toast.id !== id))
      }
    }
  })

  return (
    <ToastContext value={toasts}>
      <RadixToast.Provider>
        {children}
        {shown.map(({ id, message, tone = 'notice' }) => (
          <RadixToast.Root
            key={id}
            // `styles.css` keeps room below the page while an error is up.
            data-tone={tone}
            duration={TOAST_MS[tone]}
            // Open for as long as it is in the list, so closing it is taking it from the list. It is only ever told to close.
            open
            onOpenChange={() => {
              toasts.dismiss(id)
            }}
            className={`flex items-start justify-between gap-3 rounded-box border bg-surface p-3 text-sm shadow-lg ${TONE_CLASS[tone]}`}
          >
            {/* One line sits level with the cross; a longer message grows downwards and the cross stays at the top. */}
            <RadixToast.Description
              className="self-center"
              // An error is an alert of its own; Radix's own announcement leaves it out, so that it is said once.
              {...(tone === 'error' ? { role: 'alert', 'data-radix-toast-announce-exclude': '' } : {})}
            >
              {message}
            </RadixToast.Description>
            <RadixToast.Close asChild>
              <IconButton label="Close notification">
                <IconX />
              </IconButton>
            </RadixToast.Close>
          </RadixToast.Root>
        ))}
        {createPortal(
          // A dialog hides the rest of the page from a screen reader, live regions aside: `aria-live` keeps the list one of them
          // (`off`, as each toast speaks for itself). A dialog also takes the pointer from the page: the list takes it back.
          <RadixToast.Viewport
            aria-live="off"
            className="pointer-events-auto fixed right-4 bottom-4 z-50 flex w-96 max-w-[calc(100%-2rem)] flex-col gap-2"
          />,
          document.body
        )}
      </RadixToast.Provider>
    </ToastContext>
  )
}

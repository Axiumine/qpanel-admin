import { createContext, useContext } from 'react'

/** A notice says what was done; an error says what was not, stays longer and is drawn in the danger colour. */
export type ToastTone = 'notice' | 'error'

/** How long a toast stays unless it is closed, or the pointer or the keyboard rests on the toasts. */
export const TOAST_MS: Readonly<Record<ToastTone, number>> = { notice: 6_000, error: 15_000 }

export interface ToastContent {
  /** ⚠️ One of this app's own sentences, with names at most: never a password, a token or the service's text. */
  readonly message: string
  /** `notice` unless said otherwise. */
  readonly tone?: ToastTone
  /** At most one toast of a channel is on the screen: a new one takes the old one's place. */
  readonly channel?: string
}

export interface Toasts {
  /** Shows a toast and answers its id, which `dismiss` takes. No id is 0. */
  readonly show: (content: ToastContent) => number
  /** Takes a toast away, if it is still there. */
  readonly dismiss: (id: number) => void
}

/** What `ToastProvider` hands down. `null` outside one. */
export const ToastContext = createContext<Toasts | null>(null)

/** The app's toasts. `show` and `dismiss` are the same functions for as long as the provider is there. */
export const useToasts = (): Toasts => {
  const toasts = useContext(ToastContext)

  if (toasts === null) throw new Error('useToasts needs a ToastProvider above it.')

  return toasts
}

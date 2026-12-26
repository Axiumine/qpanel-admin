import { useEffect } from 'react'

import { useToasts } from '@/lib/toasts'

interface ErrorToastProps {
  /** ⚠️ One of this app's own sentences: never the service's text. */
  message: string
  /** The error it came from, where there is one: a new one says the same sentence again. */
  cause?: unknown
}

/** A failure said in a toast, which goes with what it is about: on a retry that works, or with the page. It draws nothing. */
export const ErrorToast = ({ message, cause }: ErrorToastProps) => {
  const toasts = useToasts()

  useEffect(() => {
    const id = toasts.show({ message, tone: 'error' })

    return () => {
      toasts.dismiss(id)
    }
  }, [toasts, message, cause])

  return null
}

/** Something that could not be shown: the toast, and one line where the content would be, so that the page is not blank. */
export const ContentError = ({ message, cause }: ErrorToastProps) => (
  <>
    <p className="text-sm text-ink-muted">{message}</p>
    <ErrorToast message={message} cause={cause} />
  </>
)

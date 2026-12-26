import { useRef } from 'react'

import { useToasts } from '@/lib/toasts'

/**
 * The error toast of one place of the app: a refused save, delete or other action. The function it answers shows a sentence, in place
 * of the one this place showed before, so that the same refusal is seen again; `null`, said as a new try starts or once one worked,
 * takes it away. It stays when the place itself goes: what was not done is still not done.
 */
export const useErrorToast = () => {
  const toasts = useToasts()
  /** The toast this place showed last; 0, which no toast is, before the first. */
  const shown = useRef(0)

  return (message: string | null) => {
    toasts.dismiss(shown.current)

    if (message !== null) shown.current = toasts.show({ message, tone: 'error' })
  }
}

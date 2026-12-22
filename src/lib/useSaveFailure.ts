import { useEffect, useRef, useState } from 'react'

import { useToasts } from '@/lib/toasts'

/** In front of a refusal said in a toast: what it was about, a form or a deletion, is no longer there to show it. */
export const LEFT_BEHIND_PREFIX = 'Earlier action not done. '

/**
 * Why a form's last save was refused, and the function that takes a save's answer. The sentence is said in the form. A form that was
 * closed before the service answered (another was opened meanwhile) says it in a toast, so that a refused save is not taken for a
 * done one.
 */
export const useSaveFailure = () => {
  const toasts = useToasts()
  const [failure, setFailure] = useState<string | null>(null)
  const mounted = useRef<boolean>(null)

  // Stryker disable ArrayDeclaration: equivalent, a constant dependency runs the effect once, as none does
  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false
    }
  }, [])
  // Stryker restore ArrayDeclaration

  const report = (refusal: string | null) => {
    if (mounted.current) setFailure(refusal)
    else if (refusal !== null) toasts.show({ message: `${LEFT_BEHIND_PREFIX}${refusal}`, tone: 'error' })
  }

  return [failure, report] as const
}

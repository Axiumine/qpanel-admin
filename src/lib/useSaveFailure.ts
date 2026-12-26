import { useEffect, useRef } from 'react'

import { useErrorToast } from '@/lib/useErrorToast'

/** In front of a refusal of a form that is no longer there: what it was about cannot be seen. */
export const LEFT_BEHIND_PREFIX = 'Earlier action not done. '

/**
 * The `mark` of a form whose one refusal about a field is `sentence`, a taken name say: that field then says it too, and turns red.
 */
export const takenField =
  (sentence: string, mark: (error: { message: string }) => void) =>
  (refusal: string): void => {
    if (refusal === sentence) mark({ message: refusal })
  }

/**
 * The function that takes the answer of a form's save: why it was refused, in a toast, or `null`, which takes away the toast of an
 * earlier refusal. A form that was closed before the service answered (another was opened meanwhile) says which it is, so that a
 * refused save is not taken for a done one.
 *
 * `mark` puts a refusal on the field it is about. It is called only while the form is there.
 */
export const useSaveFailure = (mark?: (refusal: string) => void) => {
  const report = useErrorToast()
  const mounted = useRef<boolean>(null)

  // Stryker disable ArrayDeclaration: equivalent, a constant dependency runs the effect once, as none does
  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false
    }
  }, [])
  // Stryker restore ArrayDeclaration

  return (refusal: string | null) => {
    if (refusal === null) {
      report(null)
    } else if (mounted.current) {
      report(refusal)
      mark?.(refusal)
    } else {
      report(`${LEFT_BEHIND_PREFIX}${refusal}`)
    }
  }
}

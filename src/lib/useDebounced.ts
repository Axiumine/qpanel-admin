import { useEffect, useState } from 'react'

/** `value`, once it has stayed the same for `milliseconds`: what is typed is asked about when the typing pauses, not on every key. */
export const useDebounced = <Value>(value: Value, milliseconds: number): Value => {
  const [settled, setSettled] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(value)
    }, milliseconds)

    return () => {
      clearTimeout(timer)
    }
  }, [value, milliseconds])

  return settled
}

import { useLayoutEffect, useRef, useState } from 'react'

/**
 * What a section has sent since the page last read `read`, or `undefined`. It stands for what was read until the page reads again, so
 * that a second change made before that answer starts from the first and does not undo it.
 */
export const useSentSinceRead = <Read extends object, Sent>(read: Read): [Sent | undefined, (sent: Sent) => void] => {
  const [last, setLast] = useState<{ readonly read: Read; readonly sent: Sent }>()
  // What is sent stands for the read on the screen when the service takes it, which may be newer than the one the save started from.
  const latest = useRef(read)

  useLayoutEffect(() => {
    latest.current = read
  }, [read])

  return [
    last?.read === read ? last.sent : undefined,
    (sent) => {
      setLast({ read: latest.current, sent })
    }
  ]
}

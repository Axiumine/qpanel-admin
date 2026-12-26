import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconRetry } from '@/components/ui/icons'
import { useFocusHandover } from '@/lib/useFocusHandover'

/**
 * What a list says when it cannot be read, with the way to ask again. A page change that fails leaves no table and no pager: without
 * this the admin would have to search or leave the page. A read that works takes the button away, and the focus on it goes to the
 * heading above.
 *
 * While the list is asked again the button is off and a line beside it says so, to a screen reader too: that line is always
 * there, empty at rest, since a live region that comes with its words may be read by none. A second failure is a new `cause`,
 * which the toast says again.
 */
interface LoadFailureProps {
  message: string
  /** The error of the read: a retry that fails again is said again. */
  cause: unknown
  /** The list is being asked: a second press would ask for nothing more. */
  busy: boolean
  onRetry: () => void
}

export const LoadFailure = ({ message, cause, busy, onRetry }: LoadFailureProps) => {
  const { ref, arm } = useFocusHandover()

  return (
    <div className="flex flex-col items-start gap-2">
      <ContentError message={message} cause={cause} />
      <div className="flex items-center gap-2">
        <IconButton
          ref={ref}
          label="Try again"
          disabled={busy}
          // Nothing of the press goes with it: urql's `reexecute` would take it for its options.
          onClick={() => {
            arm()
            onRetry()
          }}
        >
          <IconRetry />
        </IconButton>
        <p role="status" className="text-sm text-ink-muted">
          {busy ? 'Trying again…' : ''}
        </p>
      </div>
    </div>
  )
}

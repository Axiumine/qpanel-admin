import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconRetry } from '@/components/ui/icons'
import { useFocusHandover } from '@/lib/useFocusHandover'

/**
 * What a list says when it cannot be read, with the way to ask again. A page change that fails leaves no table and no pager: without
 * this the admin would have to search or leave the page. A read that works takes the button away, and the focus on it goes to the
 * heading above.
 */
interface LoadFailureProps {
  message: string
  /** The error of the read: a retry that fails again is said again. */
  cause: unknown
  onRetry: () => void
}

export const LoadFailure = ({ message, cause, onRetry }: LoadFailureProps) => {
  const { ref, arm } = useFocusHandover()

  return (
    <div className="flex flex-col items-start gap-2">
      <ContentError message={message} cause={cause} />
      <IconButton
        ref={ref}
        label="Try again"
        // Nothing of the press goes with it: urql's `reexecute` would take it for its options.
        onClick={() => {
          arm()
          onRetry()
        }}
      >
        <IconRetry />
      </IconButton>
    </div>
  )
}

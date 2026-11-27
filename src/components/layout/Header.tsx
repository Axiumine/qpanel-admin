import { useSession } from '@/auth/session'
import { Button } from '@/components/ui/Button'

/**
 * The strip across the top of the authenticated frame: who is signed in, and the way out.
 *
 * `onLogout` is optional, and the button is disabled without it: the logout flow arrives with the auth pages, and a
 * button that looks live and does nothing is worse than one that says it is not.
 */
export const Header = ({ onLogout }: { onLogout?: () => void }) => {
  const session = useSession()

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-6">
      <p className="text-sm font-medium text-ink-muted">Admin panel</p>

      <div className="flex items-center gap-4">
        {session === null ? null : <p className="text-sm text-ink-muted">{session.email}</p>}
        <Button variant="ghost" disabled={onLogout === undefined} onClick={onLogout}>
          Log out
        </Button>
      </div>
    </header>
  )
}

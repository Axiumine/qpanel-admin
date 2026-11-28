import { useSession } from '@/auth/session'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

interface HeaderProps {
  /** Ends this session. The button is disabled without it: a button that looks live and does nothing is worse. */
  onLogout?: () => void
  /**
   * Ends every session of the admin, on every device, once the admin has confirmed it in a dialog. Disabled without it,
   * for the same reason.
   */
  onLogoutAll?: () => void
  /** A sign-out is under way: both buttons stay off so that a second click cannot send a second request. */
  pending?: boolean
}

/**
 * The strip across the top of the authenticated frame: who is signed in, and the ways out.
 *
 * The identity is shown when it is known. After a reload the session is restored from the refresh cookie, which says
 * that someone is signed in and not who, so the line is left out rather than filled with a placeholder.
 */
export const Header = ({ onLogout, onLogoutAll, pending = false }: HeaderProps) => {
  const session = useSession()

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-surface px-6">
      <p className="text-sm font-medium text-ink-muted">Admin panel</p>

      <div className="flex items-center gap-4">
        {session === null || session.email === null ? null : <p className="text-sm text-ink-muted">{session.email}</p>}
        {onLogoutAll === undefined ? (
          <Button variant="ghost" disabled>
            Sign out everywhere
          </Button>
        ) : (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" disabled={pending}>
                Sign out everywhere
              </Button>
            }
            title="Sign out everywhere?"
            description="Every session of this account ends, this one included."
            confirmLabel="Sign out everywhere"
            onConfirm={onLogoutAll}
          />
        )}
        <Button variant="ghost" disabled={pending || onLogout === undefined} onClick={onLogout}>
          Log out
        </Button>
      </div>
    </header>
  )
}

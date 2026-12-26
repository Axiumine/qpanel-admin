import type { ReactNode } from 'react'

import { useSession } from '@/auth/session'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { IconLogOut, IconMonitorX } from '@/components/ui/icons'

interface HeaderProps {
  /** What opens the menu on a narrow window, at the start of the strip. */
  menu?: ReactNode
  /** The button of the page's note, before the ways out. */
  note?: ReactNode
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
export const Header = ({ menu, note, onLogout, onLogoutAll, pending = false }: HeaderProps) => {
  const session = useSession()

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-6 max-md:px-3">
      {menu}
      {/* A narrow page has no room for it beside the address and the buttons. */}
      <p className="shrink-0 text-sm font-medium text-ink-muted max-sm:hidden">Admin panel</p>

      <div className="ml-auto flex min-w-0 items-center gap-4">
        {session === null || session.email === null ? null : (
          // A long address is cut short: the buttons beside it never leave the page.
          <p className="truncate text-sm text-ink-muted">{session.email}</p>
        )}
        {note}
        {onLogoutAll === undefined ? (
          <IconButton label="Sign out everywhere" disabled>
            <IconMonitorX />
          </IconButton>
        ) : (
          <ConfirmDialog
            trigger={
              <IconButton label="Sign out everywhere" disabled={pending}>
                <IconMonitorX />
              </IconButton>
            }
            title="Sign out everywhere?"
            description="Every session of this account ends, this one included."
            confirmText="Sign out everywhere"
            destroys={false}
            confirmLabel="Sign out everywhere"
            confirmIcon={<IconMonitorX />}
            cancelLabel="Cancel sign-out"
            onConfirm={onLogoutAll}
          />
        )}
        <IconButton label="Log out of this session" disabled={pending || onLogout === undefined} onClick={onLogout}>
          <IconLogOut />
        </IconButton>
      </div>
    </header>
  )
}

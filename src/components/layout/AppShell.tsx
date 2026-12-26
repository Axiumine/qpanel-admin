import { Outlet, useRouterState } from '@tanstack/react-router'

import { PasswordConfirmProvider } from '@/auth/PasswordConfirm'
import { useIdentity } from '@/auth/useIdentity'
import { useSignOut } from '@/auth/useSignOut'
import { Header } from '@/components/layout/Header'
import { MenuDrawer, SideMenu } from '@/components/layout/SideMenu'
import { PageNote } from '@/components/notes/PageNote'

/**
 * The frame every authenticated page renders inside. Rendered by the pathless `app` route, so the setup and login
 * pages, which are outside it, get no sidebar and no header.
 */
export const AppShell = () => {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { pending, signOut, signOutEverywhere } = useSignOut()
  useIdentity()

  return (
    <PasswordConfirmProvider>
      <div className="flex h-full">
        <SideMenu pathname={pathname} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            menu={<MenuDrawer pathname={pathname} />}
            note={<PageNote page={pathname} />}
            onLogout={signOut}
            onLogoutAll={signOutEverywhere}
            pending={pending}
          />
          {/* `relative`: what a page places absolutely, such as text for a screen reader, stays in this scrolling area. Without it that
            text widens or lengthens the whole document, which then scrolls a second time. */}
          <main className="relative flex-1 overflow-auto p-6 max-md:p-4">
            <Outlet />
          </main>
        </div>
      </div>
    </PasswordConfirmProvider>
  )
}

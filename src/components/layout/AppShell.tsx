import { Outlet, useRouterState } from '@tanstack/react-router'

import { useIdentity } from '@/auth/useIdentity'
import { useSignOut } from '@/auth/useSignOut'
import { Header } from '@/components/layout/Header'
import { SideMenu } from '@/components/layout/SideMenu'

/**
 * The frame every authenticated page renders inside. Rendered by the pathless `app` route, so the setup and login
 * pages, which are outside it, get no sidebar and no header.
 */
export const AppShell = () => {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const { pending, signOut, signOutEverywhere } = useSignOut()
  useIdentity()

  return (
    <div className="flex h-full">
      <SideMenu pathname={pathname} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onLogout={signOut} onLogoutAll={signOutEverywhere} pending={pending} />
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

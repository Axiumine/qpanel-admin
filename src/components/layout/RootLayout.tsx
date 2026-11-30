import { Outlet } from '@tanstack/react-router'

import { ToastProvider } from '@/components/ui/ToastProvider'

/** What every page is inside, signed in or not: the toasts, which stay when the page changes. */
export const RootLayout = () => (
  <ToastProvider>
    <Outlet />
  </ToastProvider>
)

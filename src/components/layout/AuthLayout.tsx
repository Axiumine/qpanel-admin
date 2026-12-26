import type { ReactNode } from 'react'

import { AppVersion } from '@/components/layout/AppVersion'
import { env } from '@/env'

/**
 * The frame of the pages an admin sees before signing in: one centred column, no sidebar, no header.
 * A build that knows its release writes the app's name and that release above the title.
 */
export const AuthLayout = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-6 p-6">
    {env.appVersion === '' ? null : (
      <p className="text-lg font-bold tracking-tight">
        qPanel
        <AppVersion />
      </p>
    )}
    <h1 className="text-2xl font-semibold">{title}</h1>
    {children}
  </main>
)

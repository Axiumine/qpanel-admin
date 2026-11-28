import type { ReactNode } from 'react'

/** The frame of the pages an admin sees before signing in: one centred column, no sidebar, no header. */
export const AuthLayout = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-6 p-6">
    <h1 className="text-2xl font-semibold">{title}</h1>
    {children}
  </main>
)

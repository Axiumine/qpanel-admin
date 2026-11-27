import { Link } from '@tanstack/react-router'

export const NotFoundPage = () => (
  <main className="mx-auto flex min-h-full max-w-sm flex-col justify-center gap-2 p-6">
    <h1 className="text-2xl font-semibold">Page not found</h1>
    <p className="text-ink-muted">There is nothing at this address.</p>
    <Link to="/" className="text-brand underline">
      Back to the dashboard
    </Link>
  </main>
)

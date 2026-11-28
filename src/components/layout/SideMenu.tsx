import { Link } from '@tanstack/react-router'

/**
 * The sections of the admin app.
 *
 * The table is how the next ones arrive. Each carries the path prefixes that light it up, so a section whose pages live under
 * several prefixes (a list at `/clients`, a detail at `/client/<id>`) stays highlighted on all of them. The prefixes live in this
 * one table, so adding a page cannot leave the sidebar pointing at the wrong section: anything that makes each page announce its
 * own highlight goes stale the first time a page forgets.
 */
const SECTIONS = [
  { to: '/', label: 'Dashboard', prefixes: ['/', '/engines'] },
  { to: '/registrars', label: 'Registrars', prefixes: ['/registrars'] },
  { to: '/clients', label: 'Clients', prefixes: ['/clients'] },
  { to: '/domains', label: 'Domains', prefixes: ['/domains'] },
  { to: '/datacenters', label: 'Datacenters', prefixes: ['/datacenters'] },
  { to: '/instances', label: 'Instances', prefixes: ['/instances'] },
  { to: '/audit', label: 'Audit log', prefixes: ['/audit'] },
  { to: '/settings', label: 'Settings', prefixes: ['/settings'] }
] as const

export const isSectionActive = (pathname: string, prefixes: readonly string[]): boolean =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

export const SideMenu = ({ pathname }: { pathname: string }) => (
  <nav aria-label="Main menu" className="flex h-full w-56 shrink-0 flex-col bg-sidebar p-4 text-sidebar-ink">
    <p className="mb-6 text-lg font-bold tracking-tight text-white">qPanel</p>

    <ul className="flex flex-col gap-1">
      {SECTIONS.map((section) => (
        <li key={section.to}>
          <Link
            to={section.to}
            className={`block rounded-box px-3 py-2 text-sm ${
              isSectionActive(pathname, section.prefixes) ? 'bg-sidebar-active font-semibold text-white' : ''
            }`}
          >
            {section.label}
          </Link>
        </li>
      ))}
    </ul>
  </nav>
)

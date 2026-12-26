import { Link, Outlet } from '@tanstack/react-router'

const TAB_CLASS =
  'border-b-2 border-transparent px-3 py-2 text-sm font-medium text-ink-muted aria-[current=page]:border-brand aria-[current=page]:text-ink'

/**
 * The sections of Settings, as tabs. A new one is one row here, and its routes as children of `settingsRoute` in `src/router.tsx`.
 *
 * The router marks the open tab (`aria-current`), on its own address and on every page below it. The first one matches its address
 * exactly: every other section lives below it.
 */
const SECTIONS = [
  { to: '/settings', label: 'General', exact: true },
  { to: '/settings/registrars', label: 'Registrars', exact: false },
  { to: '/settings/datacenter-providers', label: 'Datacenter providers', exact: false },
  { to: '/settings/gpus', label: 'GPUs', exact: false }
] as const

/** The frame of every page under `/settings`: the tabs, and below them the page. Each page keeps its own heading. */
export const SettingsLayout = () => (
  <div className="flex flex-col gap-6">
    <nav aria-label="Settings sections" className="flex flex-wrap gap-2 border-b border-line">
      {SECTIONS.map((section) => (
        <Link key={section.to} to={section.to} activeOptions={{ exact: section.exact }} className={TAB_CLASS}>
          {section.label}
        </Link>
      ))}
    </nav>
    <Outlet />
  </div>
)

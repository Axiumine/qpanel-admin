import * as Dialog from '@radix-ui/react-dialog'
import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { IconMenu, IconX } from '@/components/ui/icons'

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
  { to: '/datacenters', label: 'Datacenters', prefixes: ['/datacenters', '/servers'] },
  { to: '/instances', label: 'Instances', prefixes: ['/instances'] },
  { to: '/ssh-identities', label: 'SSH identities', prefixes: ['/ssh-identities'] },
  { to: '/audit', label: 'Audit log', prefixes: ['/audit'] },
  { to: '/settings', label: 'Settings', prefixes: ['/settings'] }
] as const

export const isSectionActive = (pathname: string, prefixes: readonly string[]): boolean =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))

/** The width from which the menu stands beside the page: Tailwind's `md`, which the classes below use. */
const WIDE_WINDOW = '(min-width: 48rem)'

interface MenuContentProps {
  pathname: string
  onNavigate?: () => void
}

const MenuContent = ({ pathname, onNavigate }: MenuContentProps) => (
  <>
    <p className="mb-6 text-lg font-bold tracking-tight text-white">qPanel</p>

    <ul className="flex flex-col gap-1">
      {SECTIONS.map((section) => (
        <li key={section.to}>
          <Link
            to={section.to}
            onClick={onNavigate}
            className={`block rounded-box px-3 py-2 text-sm ${
              isSectionActive(pathname, section.prefixes) ? 'bg-sidebar-active font-semibold text-white' : ''
            }`}
          >
            {section.label}
          </Link>
        </li>
      ))}
    </ul>
  </>
)

/** The menu beside the page, on a window wide enough for both. On a narrower one `MenuDrawer` takes its place. */
export const SideMenu = ({ pathname }: { pathname: string }) => (
  <nav
    aria-label="Main menu"
    className="flex h-full w-56 shrink-0 flex-col overflow-y-auto bg-sidebar p-4 text-sidebar-ink max-md:hidden"
  >
    <MenuContent pathname={pathname} />
  </nav>
)

/**
 * The menu on a narrow window: a button that opens it over the page, as a dialog (Radix). It takes the focus and keeps it, the page
 * behind is hidden from a screen reader, and Escape, its cross, a click outside or a choice closes it and gives the focus back to the
 * button.
 */
export const MenuDrawer = ({ pathname }: { pathname: string }) => {
  const menu = useRef<HTMLElement>(null)
  /** The page the drawer was opened on, or `null` when it is closed. */
  const [openedOn, setOpenedOn] = useState<string | null>(null)

  // Another page (the browser's Back, say) closes it: forgotten at once, so that coming back does not open it again.
  if (openedOn !== null && openedOn !== pathname) setOpenedOn(null)

  // A window widened past the breakpoint has the menu beside the page, so nothing may stay over it.
  // Stryker disable ArrayDeclaration: equivalent, a constant dependency runs the effect once, as none does
  useEffect(() => {
    // A browser without `matchMedia` (jsdom is one) has no width to follow.
    const wide: MediaQueryList | undefined = window.matchMedia?.(WIDE_WINDOW)
    if (wide === undefined) return

    const close = () => {
      if (wide.matches) setOpenedOn(null)
    }

    wide.addEventListener('change', close)

    return () => {
      wide.removeEventListener('change', close)
    }
  }, [])
  // Stryker restore ArrayDeclaration

  return (
    <Dialog.Root
      open={openedOn === pathname}
      onOpenChange={(open) => {
        setOpenedOn(open ? pathname : null)
      }}
    >
      <div className="md:hidden">
        <Dialog.Trigger asChild>
          <IconButton label="Open menu">
            <IconMenu />
          </IconButton>
        </Dialog.Trigger>
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-ink/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col overflow-y-auto bg-sidebar p-4 text-sidebar-ink"
          // Radix would start on the cross, which it takes before any link: the admin came for the sections.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            // The drawer is in the page when Radix asks where to start, and its menu has links: both are there.
            const first = (menu.current as HTMLElement).querySelector('a') as HTMLAnchorElement
            first.focus()
          }}
          // The tooltip of the focused cross is the topmost layer, so Radix gives it the Escape and the drawer none.
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpenedOn(null)
          }}
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          {/* First in the drawer, so that it comes first with the keyboard going back, and drawn at the top right. */}
          <div className="absolute top-3 right-3">
            <Dialog.Close asChild>
              <IconButton label="Close menu">
                <IconX />
              </IconButton>
            </Dialog.Close>
          </div>
          <nav ref={menu} aria-label="Main menu" className="flex flex-col">
            <MenuContent
              pathname={pathname}
              onNavigate={() => {
                setOpenedOn(null)
              }}
            />
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

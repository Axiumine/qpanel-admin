/**
 * The glyphs, drawn inline: this app has no icon dependency and a few paths are not a reason to add a runtime one.
 *
 * Every icon is `aria-hidden` and not focusable. The button around it carries the name (`IconButton`), and an icon that also announced
 * itself would be read twice.
 */
const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'size-4',
  focusable: 'false',
  'aria-hidden': true
} as const

/** Edit, rename. */
export const IconPen = () => (
  <svg {...ICON_PROPS}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
)

/** Delete. */
export const IconTrash = () => (
  <svg {...ICON_PROPS}>
    <path d="M4 7h16" />
    <path d="M9 7V4h6v3" />
    <path d="m6 7 1 13h10l1-13" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
  </svg>
)

/** Ask again for what could not be read. */
export const IconRetry = () => (
  <svg {...ICON_PROPS}>
    <path d="M20 12a8 8 0 1 1-2.3-5.6" />
    <path d="M20 4v5h-5" />
  </svg>
)

/** Cancel: leave a form or a question without doing anything. */
export const IconX = () => (
  <svg {...ICON_PROPS}>
    <path d="M6 6 18 18" />
    <path d="M18 6 6 18" />
  </svg>
)

/** Reveal. */
export const IconEye = () => (
  <svg {...ICON_PROPS}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

/** Hide what was revealed. */
export const IconEyeOff = () => (
  <svg {...ICON_PROPS}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
    <path d="M4 4l16 16" />
  </svg>
)

/** Copy: one sheet over another. */
export const IconCopy = () => (
  <svg {...ICON_PROPS}>
    <rect x="8" y="8" width="13" height="13" rx="2" />
    <path d="M4 16a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 1" />
  </svg>
)

/** Connection: a plug. */
export const IconPlug = () => (
  <svg {...ICON_PROPS}>
    <path d="M12 22v-5" />
    <path d="M9 8V2" />
    <path d="M15 8V2" />
    <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
  </svg>
)

/** Unlink: a broken chain. */
export const IconUnlink = () => (
  <svg {...ICON_PROPS}>
    <path d="m18.8 12.3 1.7-1.7a5 5 0 0 0-7.1-7.1l-1.7 1.7" />
    <path d="m5.2 11.7-1.7 1.7a5 5 0 0 0 7.1 7.1l1.7-1.7" />
    <path d="M8 2v3" />
    <path d="M2 8h3" />
    <path d="M16 19v3" />
    <path d="M19 16h3" />
  </svg>
)

/** Open what is folded under a row. */
export const IconChevronDown = () => (
  <svg {...ICON_PROPS}>
    <path d="m6 9 6 6 6-6" />
  </svg>
)

/** Fold it away again. */
export const IconChevronUp = () => (
  <svg {...ICON_PROPS}>
    <path d="m6 15 6-6 6 6" />
  </svg>
)

/** Servers: two machines in a rack. */
export const IconServer = () => (
  <svg {...ICON_PROPS}>
    <rect x="2" y="3" width="20" height="8" rx="2" />
    <rect x="2" y="13" width="20" height="8" rx="2" />
    <path d="M6 7h.01" />
    <path d="M6 17h.01" />
  </svg>
)

/** Add, new. */
export const IconPlus = () => (
  <svg {...ICON_PROPS}>
    <path d="M12 5v14" />
    <path d="M5 12h14" />
  </svg>
)

/** Save what a form holds, new or changed. */
export const IconSave = () => (
  <svg {...ICON_PROPS}>
    <path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
    <path d="M17 21v-8H7v8" />
    <path d="M7 3v5h8" />
  </svg>
)

/** Confirm. */
export const IconCheck = () => (
  <svg {...ICON_PROPS}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

/** Link something that exists: a whole chain. */
export const IconLink = () => (
  <svg {...ICON_PROPS}>
    <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7" />
  </svg>
)

/** A new user, or the admin account. */
export const IconUserPlus = () => (
  <svg {...ICON_PROPS}>
    <circle cx="9" cy="7" r="4" />
    <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
    <path d="M19 8v6" />
    <path d="M22 11h-6" />
  </svg>
)

/** Take back what was about to happen. */
export const IconUndo = () => (
  <svg {...ICON_PROPS}>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
)

/** Change a password. */
export const IconKey = () => (
  <svg {...ICON_PROPS}>
    <circle cx="7.5" cy="15.5" r="4.5" />
    <path d="m10.7 12.3 9.8-9.8" />
    <path d="m16 7 3 3" />
  </svg>
)

/** Close a port: the closing knock. */
export const IconLock = () => (
  <svg {...ICON_PROPS}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
)

/** Open a port: the opening knock. */
export const IconLockOpen = () => (
  <svg {...ICON_PROPS}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 7.7-1.5" />
  </svg>
)

/** Send an email. */
export const IconMail = () => (
  <svg {...ICON_PROPS}>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
)

/** Search. */
export const IconSearch = () => (
  <svg {...ICON_PROPS}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>
)

/** Apply a filter. */
export const IconFilter = () => (
  <svg {...ICON_PROPS}>
    <path d="M3 4h18l-7 8v6l-4 2v-8Z" />
  </svg>
)

/** Clear the filters. */
export const IconFilterOff = () => (
  <svg {...ICON_PROPS}>
    <path d="M3 4h18l-7 8v6l-4 2v-8Z" />
    <path d="M3 3l18 18" />
  </svg>
)

/** The page before. */
export const IconChevronLeft = () => (
  <svg {...ICON_PROPS}>
    <path d="m15 18-6-6 6-6" />
  </svg>
)

/** The page after. */
export const IconChevronRight = () => (
  <svg {...ICON_PROPS}>
    <path d="m9 18 6-6-6-6" />
  </svg>
)

/** Move up. */
export const IconArrowUp = () => (
  <svg {...ICON_PROPS}>
    <path d="M12 19V5" />
    <path d="m5 12 7-7 7 7" />
  </svg>
)

/** Move down. */
export const IconArrowDown = () => (
  <svg {...ICON_PROPS}>
    <path d="M12 5v14" />
    <path d="m19 12-7 7-7-7" />
  </svg>
)

/** Archive. */
export const IconArchive = () => (
  <svg {...ICON_PROPS}>
    <rect x="3" y="4" width="18" height="4" rx="1" />
    <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
    <path d="M10 12h4" />
  </svg>
)

/** Take out of the archive. */
export const IconUnarchive = () => (
  <svg {...ICON_PROPS}>
    <rect x="3" y="4" width="18" height="4" rx="1" />
    <path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8" />
    <path d="m9 14 3-3 3 3" />
    <path d="M12 11v6" />
  </svg>
)

/** Log in. */
export const IconLogIn = () => (
  <svg {...ICON_PROPS}>
    <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
    <path d="m10 17 5-5-5-5" />
    <path d="M15 12H3" />
  </svg>
)

/** Log out. */
export const IconLogOut = () => (
  <svg {...ICON_PROPS}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
)

/** Sign out everywhere: a screen, on every device, crossed out. */
export const IconMonitorX = () => (
  <svg {...ICON_PROPS}>
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <path d="M12 17v4" />
    <path d="M8 21h8" />
    <path d="m14.5 12.5-5-5" />
    <path d="m9.5 12.5 5-5" />
  </svg>
)

/** Something is worth a second look: a warning sign. */
export const IconWarning = () => (
  <svg {...ICON_PROPS}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
)

/** Save a copy to a file: the export of a list. */
export const IconDownload = () => (
  <svg {...ICON_PROPS}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m7 10 5 5 5-5" />
    <path d="M12 15V3" />
  </svg>
)

/** Open the menu. */
export const IconMenu = () => (
  <svg {...ICON_PROPS}>
    <path d="M4 6h16" />
    <path d="M4 12h16" />
    <path d="M4 18h16" />
  </svg>
)

/** CPUs: a chip and its pins. */
export const IconCpu = () => (
  <svg {...ICON_PROPS}>
    <rect x="5" y="5" width="14" height="14" rx="2" />
    <rect x="9" y="9" width="6" height="6" />
    <path d="M9 2v3" />
    <path d="M15 2v3" />
    <path d="M9 19v3" />
    <path d="M15 19v3" />
    <path d="M2 9h3" />
    <path d="M2 15h3" />
    <path d="M19 9h3" />
    <path d="M19 15h3" />
  </svg>
)

/** RAM: a memory module. */
export const IconRam = () => (
  <svg {...ICON_PROPS}>
    <rect x="2" y="6" width="20" height="10" rx="1" />
    <path d="M6 10v2" />
    <path d="M10 10v2" />
    <path d="M14 10v2" />
    <path d="M18 10v2" />
    <path d="M5 16v3" />
    <path d="M9 16v3" />
    <path d="M15 16v3" />
    <path d="M19 16v3" />
  </svg>
)

/** A price: the euro sign. */
export const IconEuro = () => (
  <svg {...ICON_PROPS}>
    <path d="M4 10h12" />
    <path d="M4 14h9" />
    <path d="M19 6a8 8 0 1 0 0 12" />
  </svg>
)

/** Public addresses: the world. */
export const IconGlobe = () => (
  <svg {...ICON_PROPS}>
    <circle cx="12" cy="12" r="10" />
    <path d="M2 12h20" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
  </svg>
)

/** Private addresses: a shield. */
export const IconShield = () => (
  <svg {...ICON_PROPS}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
  </svg>
)

/** Floating addresses, which move between servers: two arrows. */
export const IconSwap = () => (
  <svg {...ICON_PROPS}>
    <path d="m16 3 4 4-4 4" />
    <path d="M20 7H4" />
    <path d="m8 21-4-4 4-4" />
    <path d="M4 17h16" />
  </svg>
)

/** Disks: a hard drive. */
export const IconDisk = () => (
  <svg {...ICON_PROPS}>
    <path d="M2 12h20" />
    <path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z" />
    <path d="M6 16h.01" />
    <path d="M10 16h.01" />
  </svg>
)

/** A server's GPUs: a graphics card with its fan. */
export const IconGpu = () => (
  <svg {...ICON_PROPS}>
    <path d="M3 3v18" />
    <path d="M3 6h17a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3" />
    <circle cx="15" cy="11.5" r="3" />
    <path d="M7 10v3" />
    <path d="M7 17v3h6v-3" />
  </svg>
)

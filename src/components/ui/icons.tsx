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

/** Remove a row from what is being edited. */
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

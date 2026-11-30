import { useCallback, useState } from 'react'

import { IconWarning } from '@/components/ui/icons'

/** What is said of a role the engine's catalogue does not know, beside its name in the box's tooltip. */
const titleOf = (role: string, unknown: readonly string[]): string =>
  unknown.includes(role) ? `${role} (not in the catalogue)` : role

// What the classes below come to, in pixels: the room after a chip (`mr-1`) and the count of those left out (`w-7`).
const GAP = 4
const MORE = 28

/** How many chips of these widths show whole in the room: all of them, or as many as leave room for the count of the others. */
const fittingCount = (widths: readonly number[], room: number): number => {
  // Where each chip ends, after those before it.
  let end = -GAP
  const ends = widths.map((width) => (end += GAP + width))
  return end <= room ? widths.length : ends.filter((right) => right + GAP + MORE <= room).length
}

const widthOf = (element: Element): number => element.getBoundingClientRect().width

interface RoleLineProps {
  /** Names the list for a screen reader. */
  label: string
  roles: readonly string[]
  /** The entries of `roles` the engine's catalogue does not know. */
  unknown: readonly string[]
}

/**
 * The roles of one line of a table, side by side on one line: the chips that fit whole, then how many more there are, as "+3". No chip
 * is ever cut: one that does not fit is not drawn, but stays in the list a screen reader reads, and the box's `title` says them all. A
 * role the catalogue does not know is marked in colour and in words, and a sign in front of the line says that there is one, which the
 * count could hide.
 */
export const RoleLine = ({ label, roles, unknown }: RoleLineProps) => {
  const [shown, setShown] = useState(roles.length)
  const hidden = roles.length - shown

  // Counts again when the roles change, and when the room or a chip changes its size: the window, the font.
  const measure = useCallback(
    (box: HTMLDivElement) => {
      const chips = [...box.querySelectorAll('li')]
      const fit = () => {
        const room = widthOf(box)
        // A box with no width is not laid out: nothing is known not to fit.
        setShown(room === 0 ? roles.length : fittingCount(chips.map(widthOf), room))
      }
      fit()
      const observer = new ResizeObserver(fit)
      for (const element of [box, ...chips]) observer.observe(element)

      return () => {
        observer.disconnect()
      }
    },
    [roles]
  )

  return (
    <div title={roles.map((role) => titleOf(role, unknown)).join(', ')} className="flex items-center gap-1">
      {unknown.length === 0 ? null : (
        <span className="shrink-0">
          <IconWarning />
        </span>
      )}
      {/* `relative`: the chips that are not drawn stay inside this box, and are cut with it. */}
      <div ref={measure} className="relative flex min-w-0 flex-1 items-center overflow-hidden">
        <ul aria-label={label} className="flex">
          {roles.map((role, position) => (
            // Not drawn, but of its own width, which is measured, and read by a screen reader.
            <li
              key={role}
              className={position < shown ? 'mr-1 shrink-0' : 'pointer-events-none absolute top-0 left-0 opacity-0'}
            >
              {unknown.includes(role) ? (
                <>
                  <code className="rounded-box border border-warning bg-warning px-1.5 py-0.5 text-xs">{role}</code>
                  <span className="sr-only">Not in the catalogue</span>
                </>
              ) : (
                <code className="rounded-box border border-line bg-canvas px-1.5 py-0.5 text-xs">{role}</code>
              )}
            </li>
          ))}
        </ul>
        {hidden > 0 ? (
          // The list says every role: this is for the eye only.
          <span aria-hidden="true" className="w-7 shrink-0 text-center font-semibold text-ink-muted">
            +{hidden}
          </span>
        ) : null}
      </div>
    </div>
  )
}

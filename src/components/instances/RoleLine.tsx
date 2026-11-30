import { IconWarning } from '@/components/ui/icons'

/** What is said of a role the engine's catalogue does not know, beside its name in the box's tooltip. */
const titleOf = (role: string, unknown: readonly string[]): string =>
  unknown.includes(role) ? `${role} (not in the catalogue)` : role

interface RoleLineProps {
  /** Names the list for a screen reader. */
  label: string
  roles: readonly string[]
  /** The entries of `roles` the engine's catalogue does not know. */
  unknown: readonly string[]
}

/**
 * The roles of one line of a table, side by side on one line, cut with an ellipsis where they are longer than their room: the box's
 * `title` says them all. A role the catalogue does not know is marked in colour and in words, and a sign in front of the line says that
 * there is one, which a cut line could hide.
 */
export const RoleLine = ({ label, roles, unknown }: RoleLineProps) => (
  <div
    title={roles.map((role) => titleOf(role, unknown)).join(', ')}
    className="flex max-w-24 items-center gap-1 @4xl:max-w-32 @5xl:max-w-44 @7xl:max-w-72"
  >
    {unknown.length === 0 ? null : (
      <span className="shrink-0">
        <IconWarning />
      </span>
    )}
    {/* `relative`: the hidden words stay inside the list, and are cut with it. */}
    <ul aria-label={label} className="relative block min-w-0 truncate">
      {roles.map((role) => (
        <li key={role} className="mr-1 inline">
          {unknown.includes(role) ? (
            <>
              <code className="rounded-box border border-warning bg-warning px-1.5 py-0.5">{role}</code>
              <span className="sr-only">Not in the catalogue</span>
            </>
          ) : (
            <code className="rounded-box border border-line bg-canvas px-1.5 py-0.5">{role}</code>
          )}
        </li>
      ))}
    </ul>
  </div>
)

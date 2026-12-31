import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'
import { IconTrash } from '@/components/ui/icons'

interface RoleChipsProps {
  /** Names the list for a screen reader. */
  label: string
  roles: readonly string[]
  /** The entries of `roles` the engine's catalogue does not know: each says so, because a free entry is allowed but worth a second look. */
  unknown: readonly string[]
  /** When given, each entry has a button that removes it. */
  onRemove?: ((index: number) => void) | undefined
}

/**
 * A list of roles, side by side and wrapping, each with a warning when the catalogue does not know it, and a remove button where the list is being
 * edited. A line of a table shows its roles with `RoleLine`.
 */
export const RoleChips = ({ label, roles, unknown, onRemove }: RoleChipsProps) => (
  <ul aria-label={label} className="flex flex-wrap items-center gap-x-4 gap-y-1">
    {roles.map((role, index) => (
      <li key={role} className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
        <code className="rounded-box border border-line bg-canvas px-2 py-0.5 break-all">{role}</code>
        {unknown.includes(role) ? <Badge tone="warning">Not in the catalogue</Badge> : null}
        {onRemove === undefined ? null : (
          <IconButton
            variant="danger"
            label={`Remove role ${role}`}
            tooltip="Remove role"
            onClick={() => {
              onRemove(index)
            }}
          >
            <IconTrash />
          </IconButton>
        )}
      </li>
    ))}
  </ul>
)

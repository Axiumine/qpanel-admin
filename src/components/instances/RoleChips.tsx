import { Badge } from '@/components/ui/Badge'
import { IconButton } from '@/components/ui/IconButton'
import { IconMinus } from '@/components/ui/icons'

interface RoleChipsProps {
  /** Names the list for a screen reader. */
  label: string
  roles: readonly string[]
  /** The entries of `roles` the engine's catalogue does not know: each says so, because a free entry is allowed but worth a second look. */
  unknown: readonly string[]
  /** When given, each entry has a button that removes it. */
  onRemove?: ((index: number) => void) | undefined
  /** Set where the list is a cell of a table: the entries stand side by side, so that a row stays one line while there is room. */
  inline?: boolean
}

/**
 * A list of roles, one per line (side by side where `inline`), each with a warning when the catalogue does not know it, and a remove button
 * where the list is being edited.
 */
export const RoleChips = ({ label, roles, unknown, onRemove, inline = false }: RoleChipsProps) => (
  <ul aria-label={label} className={inline ? 'flex flex-wrap gap-x-3 gap-y-1' : 'flex flex-col gap-1'}>
    {roles.map((role, index) => (
      <li key={role} className="flex flex-wrap items-center gap-2 text-sm">
        <code className="rounded-box border border-line bg-canvas px-2 py-0.5 break-all">{role}</code>
        {unknown.includes(role) ? <Badge tone="warning">Not in the catalogue</Badge> : null}
        {onRemove === undefined ? null : (
          <IconButton
            label={`Remove role ${role}`}
            tooltip="Remove role"
            onClick={() => {
              onRemove(index)
            }}
          >
            <IconMinus />
          </IconButton>
        )}
      </li>
    ))}
  </ul>
)

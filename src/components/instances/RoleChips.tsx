import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

interface RoleChipsProps {
  /** Names the list for a screen reader. */
  label: string
  roles: readonly string[]
  /** The entries of `roles` the engine's catalogue does not know: each says so, because a free entry is allowed but worth a second look. */
  unknown: readonly string[]
  /** When given, each entry has a button that removes it. */
  onRemove?: ((index: number) => void) | undefined
}

/** A list of roles, one per line, each with a warning when the catalogue does not know it, and a remove button where the list is being edited. */
export const RoleChips = ({ label, roles, unknown, onRemove }: RoleChipsProps) => (
  <ul aria-label={label} className="flex flex-col gap-1">
    {roles.map((role, index) => (
      <li key={`${String(index)}:${role}`} className="flex flex-wrap items-center gap-2 text-sm">
        <code className="rounded-box border border-line bg-canvas px-2 py-0.5 break-all">{role}</code>
        {unknown.includes(role) ? <Badge tone="warning">Not in the catalogue</Badge> : null}
        {onRemove === undefined ? null : (
          <Button
            variant="ghost"
            aria-label={`Remove role ${role}`}
            onClick={() => {
              onRemove(index)
            }}
          >
            Remove
          </Button>
        )}
      </li>
    ))}
  </ul>
)

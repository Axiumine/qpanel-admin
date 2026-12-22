import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { IconButton } from '@/components/ui/IconButton'
import { IconTrash } from '@/components/ui/icons'

interface DeleteButtonProps {
  /** What the button that confirms is called: the action and its object ("Delete server"). */
  action: string
  /** The name of the button in the page, when it says which one ("Delete server web-1"). */
  label?: string
  /** What the tooltip of that button says, when it is not `action`. */
  tooltip?: string
  title: string
  /** What goes, and that there is no way back. */
  description: string
  /** Runs when the admin confirms. */
  onConfirm: () => void
}

/** The button that deletes one thing: a red bin that asks first (`ConfirmDialog`). Every delete of the app asks this way. */
export const DeleteButton = ({ action, label = action, tooltip = action, title, description, onConfirm }: DeleteButtonProps) => (
  <ConfirmDialog
    trigger={
      <IconButton variant="danger" label={label} tooltip={tooltip}>
        <IconTrash />
      </IconButton>
    }
    title={title}
    description={description}
    confirmText="Delete"
    confirmLabel={action}
    confirmIcon={<IconTrash />}
    cancelLabel="Cancel deletion"
    onConfirm={onConfirm}
  />
)

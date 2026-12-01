import type { ReactNode } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { IconTrash, IconUndo } from '@/components/ui/icons'

interface RemovableSecretProps {
  /** What the secret is, in lower case: it names the buttons. */
  noun: string
  /** Whether one is stored: only then is there one to remove. */
  stored: boolean
  removing: boolean
  onRemoving: (removing: boolean) => void
  /**
   * The field a new one is typed in, given the button that removes the stored one, to put on its own line (`beside`): `undefined`
   * where nothing is stored. The field is hidden while the stored one is to be removed: what is on the screen is what is sent.
   */
  children: (remove: ReactNode) => ReactNode
}

/** A write-only secret of a form: its field, and the way to remove the stored one instead, which can be taken back before the save. */
export const RemovableSecret = ({ noun, stored, removing, onRemoving, children }: RemovableSecretProps) =>
  removing ? (
    <div className="flex items-center gap-2">
      <p role="status" className="text-sm">
        {`The ${noun} will be removed when you save.`}
      </p>
      <IconButton
        label={`Keep ${noun}`}
        onClick={() => {
          onRemoving(false)
        }}
      >
        <IconUndo />
      </IconButton>
    </div>
  ) : (
    children(
      stored ? (
        <IconButton
          variant="danger"
          label={`Remove ${noun}`}
          onClick={() => {
            onRemoving(true)
          }}
        >
          <IconTrash />
        </IconButton>
      ) : undefined
    )
  )

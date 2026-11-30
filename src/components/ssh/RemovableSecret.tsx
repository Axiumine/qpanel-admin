import type { ReactNode } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { IconKeyOff, IconUndo } from '@/components/ui/icons'

interface RemovableSecretProps {
  /** What the secret is, in lower case: it names the buttons. */
  noun: string
  /** Whether one is stored: only then is there one to remove. */
  stored: boolean
  removing: boolean
  onRemoving: (removing: boolean) => void
  /** The field a new one is typed in. It is hidden while the stored one is to be removed: what is on the screen is what is sent. */
  children: ReactNode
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
    <div className="flex flex-col gap-1">
      {children}
      {stored ? (
        <div>
          <IconButton
            label={`Remove ${noun}`}
            onClick={() => {
              onRemoving(true)
            }}
          >
            <IconKeyOff />
          </IconButton>
        </div>
      ) : null}
    </div>
  )

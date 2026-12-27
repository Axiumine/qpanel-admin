import type { ChangeEvent } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { IconTrash } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import type { IconChange } from '@/registrars/iconChange'
import { shownIcon } from '@/registrars/iconChange'

interface IconFieldProps {
  /** What the admin has done to the icon (`useIconChoice`), and what is saved. */
  icon: IconChange
  saved: string | null
  error: string | undefined
  onChoose: (event: ChangeEvent<HTMLInputElement>) => Promise<void>
  onRemove: () => void
  /** What the picture is called: an icon, or a datacenter provider's logo. */
  noun?: 'Icon' | 'Logo'
}

/** The icon of a form: its preview with the button that removes it, and the file chooser. */
export const IconField = ({ icon, saved, error, onChoose, onRemove, noun = 'Icon' }: IconFieldProps) => {
  const shown = shownIcon(icon, saved)
  const called = noun.toLowerCase()

  return (
    <div className="flex flex-col gap-2">
      {shown === null ? null : (
        <div className="flex items-center gap-3">
          <img src={shown} alt={`${noun} preview`} className="size-12 rounded-box border border-line object-contain" />
          <IconButton variant="danger" label={`Remove ${called}`} onClick={onRemove}>
            <IconTrash />
          </IconButton>
        </div>
      )}
      {icon.kind === 'remove' ? (
        <p role="status" className="text-sm">
          {`The ${called} will be removed when you save.`}
        </p>
      ) : null}
      <TextField
        label={noun}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        hint="Optional. PNG, JPEG, WebP or SVG, at most 128 KB. A PNG, JPEG or WebP that is not square is cut to a square at its centre."
        // The reasons a file is refused are written for an icon.
        error={error?.replace('The icon', `The ${called}`)}
        onChange={(event) => void onChoose(event)}
      />
    </div>
  )
}

import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { Button } from '@/components/ui/Button'
import { IconSave } from '@/components/ui/icons'

/** The line at the head of a form that holds the cross that leaves it: at the right edge of the form's card. */
export const FormCorner = ({ children }: { children: ReactNode }) => <div className="flex justify-end">{children}</div>

interface SaveButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label' | 'children'> {
  /** The accessible name, which begins with the word the button shows and says what is saved ("Save new server"). */
  label: string
}

/**
 * The button that saves a form, in every card: at the right edge of its foot, the save icon and the word "Save". It submits the form it
 * is in; one that saves with a press of its own says `type="button"`.
 */
export const SaveButton = ({ label, ...button }: SaveButtonProps) => (
  <div className="flex justify-end">
    <Button type="submit" aria-label={label} {...button}>
      <IconSave />
      Save
    </Button>
  </div>
)

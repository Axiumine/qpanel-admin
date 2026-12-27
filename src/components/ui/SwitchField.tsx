import type { ComponentProps } from 'react'

export interface SwitchFieldProps extends Omit<ComponentProps<'input'>, 'type' | 'role'> {
  label: string
}

/** A switch with its label around it, so the whole line is the click target. Spread `register(...)` on it. */
export const SwitchField = ({ label, ...input }: SwitchFieldProps) => (
  <label className="flex items-center gap-2 text-sm">
    <input {...input} type="checkbox" role="switch" className="switch" />
    {label}
  </label>
)

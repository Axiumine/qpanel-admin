import type { ComponentProps } from 'react'

export interface CheckboxFieldProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: string
}

/** A checkbox with its label around it, so the whole line is the click target. Spread `register(...)` on it. */
export const CheckboxField = ({ label, ...input }: CheckboxFieldProps) => (
  <label className="flex items-center gap-2 text-sm">
    <input {...input} type="checkbox" className="size-4 accent-brand" />
    {label}
  </label>
)

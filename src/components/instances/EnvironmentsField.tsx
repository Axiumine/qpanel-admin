import type { ComponentProps } from 'react'
import { useId } from 'react'

import { CheckboxField } from '@/components/ui/CheckboxField'
import { ENVIRONMENT_LABEL, ENVIRONMENTS } from '@/domains/environment'

export interface EnvironmentsFieldProps extends Omit<ComponentProps<'input'>, 'type' | 'value'> {
  /** The reason the choice was refused, in words. It takes the place of the hint and is announced the moment it appears. */
  error?: string | undefined
}

/**
 * The environments an instance serves: a checkbox for each, in a group named by its legend. Spread `register('environments')` on it:
 * the boxes share the name, and react-hook-form reads the ticked ones as a list, in their order.
 */
export const EnvironmentsField = ({ error, ...input }: EnvironmentsFieldProps) => {
  const messageId = useId()

  return (
    <fieldset aria-describedby={messageId} className="flex flex-col gap-2" data-invalid={error === undefined ? undefined : ''}>
      <legend className="mb-1 text-sm font-medium">Environments</legend>
      {ENVIRONMENTS.map((name) => (
        <CheckboxField key={name} {...input} label={ENVIRONMENT_LABEL[name]} value={name} aria-invalid={error !== undefined} />
      ))}
      <p
        id={messageId}
        role={error === undefined ? undefined : 'alert'}
        className={error === undefined ? 'text-xs text-ink-muted' : 'text-xs text-danger'}
      >
        {error ?? 'Choose every environment the instance serves.'}
      </p>
    </fieldset>
  )
}

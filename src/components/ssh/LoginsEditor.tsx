import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconArrowUp, IconMinus, IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import type { Logins } from '@/ssh/logins'
import {
  addLogin,
  addStep,
  canAddLogin,
  canAddStep,
  methodLabel,
  METHODS,
  moveStepUp,
  removeLogin,
  removeStep
} from '@/ssh/logins'

interface LoginsEditorProps {
  logins: Logins
  /** Why the ways cannot be saved, or `null`. */
  problem: string | null
  onChange: (logins: Logins) => void
}

/**
 * The ways a user logs in: any one of them is enough, and the steps of a way are asked in order. A way is added empty and given its
 * steps one by one; a step is moved earlier or removed.
 */
export const LoginsEditor = ({ logins, problem, onChange }: LoginsEditorProps) => (
  <fieldset className="flex flex-col gap-3">
    <legend className="text-sm font-medium">Ways to log in</legend>
    <p className="text-xs text-ink-muted">Any one of these ways is enough. The steps of a way are asked in order.</p>
    {logins.map((steps, way) => {
      const number = String(way + 1)

      return (
        // A way has no name of its own: its place in the list is what it is.
        <div
          key={way}
          role="group"
          aria-label={`Way ${number}`}
          className="flex flex-col gap-2 rounded-box border border-line p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">{`Way ${number}`}</p>
            <IconButton
              variant="danger"
              label={`Remove way ${number}`}
              tooltip="Remove way"
              onClick={() => {
                onChange(removeLogin(logins, way))
              }}
            >
              <IconTrash />
            </IconButton>
          </div>
          {steps.length === 0 ? (
            <p className="text-sm text-ink-muted">No step yet.</p>
          ) : (
            <ol aria-label={`Steps of way ${number}`} className="flex list-inside list-decimal flex-col gap-1">
              {steps.map((method, step) => {
                const place = `step ${String(step + 1)} of way ${number}`

                return (
                  // A step has no name of its own either: a public key may be asked twice.
                  <li key={step} className="flex items-center gap-2 text-sm">
                    <span className="min-w-32">{`${String(step + 1)}. ${methodLabel(method)}`}</span>
                    <IconButton
                      variant="bare"
                      label={`Move ${place} earlier`}
                      tooltip="Ask earlier"
                      disabled={step === 0}
                      onClick={() => {
                        onChange(moveStepUp(logins, way, step))
                      }}
                    >
                      <IconArrowUp />
                    </IconButton>
                    <IconButton
                      variant="bare"
                      label={`Remove ${place}`}
                      tooltip="Remove step"
                      onClick={() => {
                        onChange(removeStep(logins, way, step))
                      }}
                    >
                      <IconMinus />
                    </IconButton>
                  </li>
                )
              })}
            </ol>
          )}
          <SelectField
            label={`Add a step to way ${number}`}
            value=""
            onChange={(event) => {
              const method = METHODS.find((candidate) => candidate === event.target.value)

              // The empty first choice is no method.
              if (method !== undefined) onChange(addStep(logins, way, method))
            }}
          >
            <option value="">Choose what is asked next</option>
            {METHODS.filter((method) => canAddStep(steps, method)).map((method) => (
              <option key={method} value={method}>
                {methodLabel(method)}
              </option>
            ))}
          </SelectField>
        </div>
      )
    })}
    <div>
      <IconButton
        label="Add way to log in"
        disabled={!canAddLogin(logins)}
        onClick={() => {
          onChange(addLogin(logins))
        }}
      >
        <IconPlus />
      </IconButton>
    </div>
    {problem === null ? null : <FormError message={problem} />}
  </fieldset>
)

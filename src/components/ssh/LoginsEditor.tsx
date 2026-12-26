import { useState } from 'react'

import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { IconButton } from '@/components/ui/IconButton'
import { IconArrowUp, IconPlus, IconTrash } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { focusFirstField } from '@/lib/focusFirstField'
import type { WayDraft } from '@/ssh/logins'
import {
  addStep,
  addWay,
  canAddStep,
  canAddWay,
  changeWay,
  methodLabel,
  METHODS,
  moveStepUp,
  removeStep,
  removeWay
} from '@/ssh/logins'

/** Why what is typed for a way cannot be saved, field by field. */
export interface WayProblems {
  readonly password?: string | undefined
  readonly otp?: string | undefined
  readonly notes?: string | undefined
}

interface LoginsEditorProps {
  ways: readonly WayDraft[]
  /** Why the ways cannot be saved, or `null`. */
  problem: string | null
  /** The problems of each way's fields, by the way's key. */
  problems: ReadonlyMap<number, WayProblems>
  onChange: (ways: readonly WayDraft[]) => void
}

/**
 * The ways an SSH user logs in, any one of them enough. Each is a list of steps asked in order (a public key, a password, a one-time
 * code), and has its own password, one-time code secret and note. A way is added empty and takes steps one at a time, and a step moves
 * earlier.
 */
export const LoginsEditor = ({ ways, problem, problems, onChange }: LoginsEditorProps) => {
  /** The key of the way the + added last: its first field takes the focus as it appears. */
  const [added, setAdded] = useState<number>()

  return (
    <fieldset className="flex flex-col gap-3" data-invalid={problem === null ? undefined : ''}>
      <legend className="text-sm font-medium">Ways to log in</legend>
      <p className="text-xs text-ink-muted">Any one way is enough. The steps of a way are asked in order.</p>
      {ways.map((way, index) => {
        const number = String(index + 1)
        const change = (to: Partial<WayDraft>) => {
          onChange(changeWay(ways, way.key, to))
        }
        const wrong = problems.get(way.key) ?? {}

        return (
          <div
            key={way.key}
            ref={way.key === added ? focusFirstField : undefined}
            role="group"
            aria-label={`Way ${number}`}
            className="field-grid rounded-box border border-line p-3"
          >
            <div className="col-span-full flex items-center justify-between gap-2">
              <p className="text-sm font-semibold">{`Way ${number}`}</p>
              <IconButton
                variant="danger"
                label={`Remove way ${number}`}
                tooltip="Remove way"
                onClick={() => {
                  onChange(removeWay(ways, way.key))
                }}
              >
                <IconTrash />
              </IconButton>
            </div>
            {way.steps.length === 0 ? (
              <p className="col-span-full text-sm text-ink-muted">No step yet.</p>
            ) : (
              <ol aria-label={`Steps of way ${number}`} className="col-span-full flex list-inside list-decimal flex-col gap-1">
                {way.steps.map((method, step) => {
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
                          change({ steps: moveStepUp(way.steps, step) })
                        }}
                      >
                        <IconArrowUp />
                      </IconButton>
                      <IconButton
                        variant="danger"
                        label={`Remove ${place}`}
                        tooltip="Remove step"
                        onClick={() => {
                          change({ steps: removeStep(way.steps, step) })
                        }}
                      >
                        <IconTrash />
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
                if (method !== undefined) change({ steps: addStep(way.steps, method) })
              }}
            >
              <option value="">Choose what is asked next</option>
              {METHODS.filter((method) => canAddStep(way.steps, method)).map((method) => (
                <option key={method} value={method}>
                  {methodLabel(method)}
                </option>
              ))}
            </SelectField>
            <RemovableSecret
              noun={`password of way ${number}`}
              stored={way.hasPassword}
              removing={way.removingPassword}
              onRemoving={(removingPassword) => {
                change({ removingPassword })
              }}
            >
              {(remove) => (
                <PasswordField
                  label={`Password of way ${number}`}
                  subject={`password of way ${number}`}
                  stored
                  hint={
                    way.hasPassword
                      ? 'A password is stored. Leave this empty to keep it, or type a new one.'
                      : 'Optional. It is stored encrypted and can be revealed later.'
                  }
                  error={wrong.password}
                  beside={remove}
                  value={way.password}
                  onChange={(event) => {
                    change({ password: event.target.value })
                  }}
                />
              )}
            </RemovableSecret>
            <RemovableSecret
              noun={`one-time code secret of way ${number}`}
              stored={way.hasOtp}
              removing={way.removingOtp}
              onRemoving={(removingOtp) => {
                change({ removingOtp })
              }}
            >
              {(remove) => (
                <PasswordField
                  label={`One-time code secret of way ${number}`}
                  subject={`one-time code secret of way ${number}`}
                  stored
                  hint={
                    way.hasOtp
                      ? 'A secret is stored. Leave this empty to keep it, or type a new one.'
                      : 'Optional: the seed or the recovery codes behind the one-time code.'
                  }
                  error={wrong.otp}
                  beside={remove}
                  value={way.otp}
                  onChange={(event) => {
                    change({ otp: event.target.value })
                  }}
                />
              )}
            </RemovableSecret>
            <TextareaField
              label={`Notes of way ${number}`}
              error={wrong.notes}
              value={way.notes}
              onChange={(event) => {
                change({ notes: event.target.value })
              }}
            />
          </div>
        )
      })}
      <div>
        <IconButton
          label="Add way to log in"
          disabled={!canAddWay(ways)}
          onClick={() => {
            const next = addWay(ways)

            setAdded(next[ways.length]!.key)
            onChange(next)
          }}
        >
          <IconPlus />
        </IconButton>
      </div>
      {problem === null ? null : (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      )}
    </fieldset>
  )
}

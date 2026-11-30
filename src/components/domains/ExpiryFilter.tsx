import { useId, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { IconFilter } from '@/components/ui/icons'
import { countOf } from '@/lib/format'

/** The longest look-ahead the service takes: `expiringWithinDays` is 0 to 3650. */
export const EXPIRING_DAYS_MAX = 3650

const PRESETS = [30, 60, 90] as const

const DAYS_MESSAGE = `Enter a whole number of days, 0 to ${String(EXPIRING_DAYS_MAX)}.`

interface ExpiryFilterProps {
  /** The look-ahead the list is using now, in days, or `null` for no filter. */
  value: number | null
  onChange: (days: number | null) => void
}

/**
 * "Expiring within": three presets and a number field for any other look-ahead. A preset applies at once; the number applies when it
 * is sent, like a search, and an empty one is "any time" again. The domains that have already expired are in the list too.
 */
export const ExpiryFilter = ({ value, onChange }: ExpiryFilterProps) => {
  const id = useId()
  const [draft, setDraft] = useState(value === null ? '' : String(value))
  const [error, setError] = useState<string | undefined>(undefined)

  const choose = (days: number | null) => {
    setDraft(days === null ? '' : String(days))
    setError(undefined)
    onChange(days)
  }

  return (
    <form
      aria-label="Expiring within"
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()

        const text = draft.trim()

        if (text === '') {
          choose(null)
          return
        }

        const days = /^\d+$/u.test(text) ? Number(text) : null

        if (days === null || days > EXPIRING_DAYS_MAX) {
          setError(DAYS_MESSAGE)
          return
        }

        choose(days)
      }}
    >
      <p className="self-center text-sm font-medium">Expiring within</p>
      {PRESETS.map((days) => (
        <Button
          key={days}
          variant="ghost"
          aria-pressed={value === days}
          onClick={() => {
            choose(days)
          }}
        >
          {countOf(days, 'day')}
        </Button>
      ))}
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          Days
        </label>
        <input
          id={id}
          inputMode="numeric"
          value={draft}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : `${id}-error`}
          onChange={(event) => {
            setDraft(event.target.value)
          }}
          className="w-24 rounded-box border border-line bg-surface px-3 py-2 text-sm aria-invalid:border-danger"
        />
      </div>
      <IconButton type="submit" variant="primary" label="Apply expiry filter">
        <IconFilter />
      </IconButton>
      <Button
        variant="ghost"
        aria-pressed={value === null}
        onClick={() => {
          choose(null)
        }}
      >
        Any time
      </Button>
      {error === undefined ? null : (
        <p id={`${id}-error`} role="alert" className="basis-full text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  )
}

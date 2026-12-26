import type { KeyboardEvent, Ref } from 'react'
import { useId, useState } from 'react'

import { ErrorToast } from '@/components/ui/ErrorToast'
import type { Option, OptionsQuery } from '@/domains/options'
import { formatNumber } from '@/lib/format'
import { useDebounced } from '@/lib/useDebounced'

/** How long the typing has to pause before the service is asked. */
export const SEARCH_DELAY_MS = 250

/** The longest search text the service takes. */
const SEARCH_MAX = 200

export const SEARCHING = 'Searching…'
export const NOTHING_MATCHES = 'Nothing matches.'
export const SEARCH_UNAVAILABLE = 'Could not search. Try again in a moment.'

export interface SearchPickerProps {
  label: string
  /** The entry chosen, or `null` for none. */
  selected: Option | null
  onSelect: (option: Option) => void
  /** The entries that match `term` (`''` for the first ones), asked of the service only while `paused` is off: a hook. */
  useSearch: (term: string, paused: boolean) => OptionsQuery
  /** The reason the field was refused, in words. */
  error?: string | undefined
  onBlur?: (() => void) | undefined
  ref?: Ref<HTMLInputElement>
}

/** What a screen reader is told, and the eye reads, above the entries. */
const statusOf = (failed: boolean, total: number | undefined, listed: number): string => {
  if (failed) return SEARCH_UNAVAILABLE
  if (total === undefined) return SEARCHING
  if (total === 0) return NOTHING_MATCHES
  if (total > listed)
    return `Only the first ${formatNumber(listed)} of ${formatNumber(total)} are listed: type more to narrow them.`

  return `${formatNumber(total)} found.`
}

/**
 * A picker that searches as the admin types (the ARIA combobox pattern): what is typed is asked of the service after a pause, and the
 * entries it answers are chosen with the arrows and Enter, or with a click. Only choosing changes the value: leaving the field, or
 * Escape, puts the chosen entry's name back.
 */
export const SearchPicker = ({ label, selected, onSelect, useSearch, error, onBlur, ref }: SearchPickerProps) => {
  const id = useId()
  const listId = `${id}-list`
  const messageId = `${id}-message`
  /** What is being typed, or `null` while the input shows the chosen entry. */
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const term = draft === null ? '' : draft.trim()
  const asked = useDebounced(term, SEARCH_DELAY_MS)
  const { page, failed } = useSearch(asked, !open)

  // While the typing goes on, what the service last answered is about another text: nothing of it can be chosen.
  const answered = open && asked === term ? page : undefined
  const options = answered?.options ?? []
  const current = Math.min(active, options.length - 1)
  const chosen = options[current]

  const show = () => {
    setOpen(true)
    setActive(0)
  }

  const close = () => {
    setOpen(false)
    setDraft(null)
  }

  const choose = (option: Option) => {
    onSelect(option)
    close()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      // `current` holds this inside the list. Pressed while nothing is listed yet it gives 0: the first entry that arrives is active.
      if (open) setActive(current + 1)
      else show()
      return
    }

    // A closed list leaves every other key to the input and the form: Enter saves it.
    if (!open) return

    if (event.key === 'ArrowUp') setActive(Math.max(current - 1, 0))
    else if (event.key === 'Escape') close()
    else if (event.key === 'Enter') {
      if (chosen !== undefined) choose(chosen)
    } else return

    event.preventDefault()
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative flex flex-col">
        <input
          ref={ref}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={chosen === undefined ? undefined : `${listId}-${chosen.id}`}
          aria-invalid={error !== undefined}
          aria-describedby={error === undefined ? undefined : messageId}
          autoComplete="off"
          spellCheck={false}
          maxLength={SEARCH_MAX}
          placeholder="Type to search"
          value={draft ?? selected?.label ?? ''}
          onChange={(event) => {
            setDraft(event.target.value)
            show()
          }}
          onClick={(event) => {
            if (open) return
            // So that what is typed next replaces the name, rather than being added to it.
            event.currentTarget.select()
            show()
          }}
          onKeyDown={onKeyDown}
          onBlur={() => {
            close()
            onBlur?.()
          }}
          className="w-full rounded-box border border-line bg-surface px-3 py-2 text-sm"
        />
        <div
          className="absolute top-full z-20 mt-1 flex w-full flex-col rounded-box border border-line bg-surface shadow-lg"
          hidden={!open}
        >
          <p role="status" className="px-3 py-2 text-xs text-ink-muted">
            {open ? statusOf(failed, answered?.total, options.length) : null}
          </p>
          <ul id={listId} role="listbox" aria-label={`Matches for ${label}`} className="max-h-60 overflow-y-auto">
            {options.map((option, index) => (
              <li
                key={option.id}
                id={`${listId}-${option.id}`}
                role="option"
                aria-selected={index === current}
                ref={index === current ? (node) => node?.scrollIntoView?.({ block: 'nearest' }) : undefined}
                // The input keeps the focus: losing it would close the list before the click lands.
                onMouseDown={(event) => {
                  event.preventDefault()
                }}
                onClick={() => {
                  choose(option)
                }}
                className="cursor-pointer px-3 py-2 text-sm break-words aria-selected:bg-canvas aria-selected:font-medium"
              >
                {option.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {open && failed ? <ErrorToast message={SEARCH_UNAVAILABLE} /> : null}
      {error === undefined ? null : (
        <p id={messageId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

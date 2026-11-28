import { useId, useState } from 'react'

import { Button } from '@/components/ui/Button'

interface SearchBoxProps {
  label: string
  /** The term the list is showing now. */
  value: string
  onSearch: (term: string) => void
}

/**
 * A search field that asks when it is sent, not on every key: each search is a round trip, and a list that reshuffles under the
 * admin's fingers while they type is harder to read than one that waits. An empty term shows everything again.
 */
export const SearchBox = ({ label, value, onSearch }: SearchBoxProps) => {
  const id = useId()
  const [draft, setDraft] = useState(value)

  return (
    <form
      role="search"
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        onSearch(draft.trim())
      }}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <input
          id={id}
          type="search"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
          }}
          className="rounded-box border border-line bg-surface px-3 py-2 text-sm"
        />
      </div>
      <Button type="submit">Search</Button>
    </form>
  )
}

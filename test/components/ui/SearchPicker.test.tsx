import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import type { Ref } from 'react'
import { createRef, useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { NOTHING_MATCHES, SEARCH_DELAY_MS, SEARCH_UNAVAILABLE, SEARCHING, SearchPicker } from '@/components/ui/SearchPicker'
import { ToastProvider } from '@/components/ui/ToastProvider'
import type { Option, OptionsQuery } from '@/domains/options'

const ALL: readonly Option[] = [
  { id: 'a', label: 'Alpha' },
  { id: 'b', label: 'Beta' },
  { id: 'c', label: 'Gamma' }
]

/** A service of three entries: those whose name holds the term. */
const search = (term: string): OptionsQuery => {
  const options = ALL.filter((option) => option.label.toLowerCase().includes(term.toLowerCase()))

  return { page: { options, total: options.length }, failed: false }
}

const useSearch = vi.fn((term: string, _paused: boolean): OptionsQuery => search(term))

interface HarnessProps {
  initial?: Option | null
  error?: string
  onBlur?: () => void
  onSelect?: (option: Option) => void
  onSubmit?: () => void
  inputRef?: Ref<HTMLInputElement>
}

/** The picker as a form holds it: what is chosen goes back into it. */
const Harness = ({ initial = null, error, onBlur, onSelect, onSubmit, inputRef }: HarnessProps) => {
  const [selected, setSelected] = useState<Option | null>(initial)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit?.()
      }}
    >
      <SearchPicker
        label="Greek"
        selected={selected}
        useSearch={useSearch}
        onSelect={(option) => {
          setSelected(option)
          onSelect?.(option)
        }}
        error={error}
        onBlur={onBlur}
        ref={inputRef ?? null}
      />
    </form>
  )
}

const input = () => screen.getByRole('combobox', { name: 'Greek' })
const entries = () => screen.queryAllByRole('option')
const names = () => entries().map((entry) => entry.textContent)
const status = () => screen.queryByRole('status')?.textContent
const type = (value: string) => fireEvent.change(input(), { target: { value } })
const key = (name: string) => {
  const event = createEvent.keyDown(input(), { key: name })
  fireEvent(input(), event)

  return event
}
const wait = (milliseconds = SEARCH_DELAY_MS) => {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}
const active = () => entries().findIndex((entry) => entry.getAttribute('aria-selected') === 'true')

beforeEach(() => {
  vi.useFakeTimers()
  useSearch.mockClear()
  useSearch.mockImplementation((term) => search(term))
})

describe('SearchPicker', () => {
  it('says its states in these words', () => {
    expect([SEARCHING, NOTHING_MATCHES, SEARCH_UNAVAILABLE]).toEqual([
      'Searching…',
      'Nothing matches.',
      'Could not search. Try again in a moment.'
    ])
  })

  describe('closed', () => {
    it('is a labelled combobox that shows the chosen entry, shows no list and asks the service for nothing', () => {
      render(<Harness initial={ALL[1] as Option} />)

      expect(input()).toHaveValue('Beta')
      expect(input()).toHaveAttribute('aria-expanded', 'false')
      expect(input()).toHaveAttribute('aria-autocomplete', 'list')
      expect(input()).toHaveAttribute('autocomplete', 'off')
      expect(input()).toHaveAttribute('spellcheck', 'false')
      expect(input()).toHaveAttribute('maxlength', '200')
      expect(input()).toHaveAttribute('placeholder', 'Type to search')
      expect(input()).toHaveAttribute('type', 'text')
      expect(input()).not.toHaveAttribute('aria-activedescendant')
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
      expect(entries()).toEqual([])
      expect(useSearch).toHaveBeenLastCalledWith('', true)
      const list = document.getElementById(input().getAttribute('aria-controls') as string)
      expect(list).toHaveAttribute('role', 'listbox')
      expect(list).toHaveAttribute('aria-label', 'Matches for Greek')
    })

    it('is empty when nothing is chosen', () => {
      render(<Harness />)

      expect(input()).toHaveValue('')
    })

    it('leaves Enter, Escape and the up arrow to the form', () => {
      render(<Harness />)

      for (const name of ['Enter', 'Escape', 'ArrowUp', 'a']) expect(key(name).defaultPrevented).toBe(false)
      expect(input()).toHaveAttribute('aria-expanded', 'false')
    })

    it('says nothing while closed', () => {
      render(<Harness />)

      expect(screen.queryByText(SEARCHING)).not.toBeInTheDocument()
      expect(screen.queryByText('3 found.')).not.toBeInTheDocument()
    })
  })

  describe('opening', () => {
    it('opens on a click, selects the name so that typing replaces it, and asks for the first entries at once', () => {
      render(<Harness initial={ALL[0] as Option} />)
      const select = vi.spyOn(input() as HTMLInputElement, 'select')

      fireEvent.click(input())

      expect(input()).toHaveAttribute('aria-expanded', 'true')
      expect(select).toHaveBeenCalledTimes(1)
      expect(names()).toEqual(['Alpha', 'Beta', 'Gamma'])
      expect(status()).toBe('3 found.')
      expect(useSearch).toHaveBeenLastCalledWith('', false)
    })

    it('leaves an open list as it is on another click', () => {
      render(<Harness />)
      fireEvent.click(input())
      key('ArrowDown')
      const select = vi.spyOn(input() as HTMLInputElement, 'select')

      fireEvent.click(input())

      expect(select).not.toHaveBeenCalled()
      expect(active()).toBe(1)
    })

    it('opens on the down arrow, on the first entry', () => {
      render(<Harness />)

      expect(key('ArrowDown').defaultPrevented).toBe(true)

      expect(input()).toHaveAttribute('aria-expanded', 'true')
      expect(active()).toBe(0)
    })

    it('opens on typing', () => {
      render(<Harness />)

      type('a')

      expect(input()).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe('searching', () => {
    it('asks for what is typed, trimmed, only once the typing pauses, and offers nothing until it has', () => {
      render(<Harness />)

      type('  Ga  ')

      expect(input()).toHaveValue('  Ga  ')
      expect(status()).toBe(SEARCHING)
      expect(entries()).toEqual([])
      expect(input()).not.toHaveAttribute('aria-activedescendant')
      wait(SEARCH_DELAY_MS - 1)
      expect(useSearch).not.toHaveBeenCalledWith('Ga', false)
      wait(1)
      expect(useSearch).toHaveBeenLastCalledWith('Ga', false)
      expect(names()).toEqual(['Gamma'])
      expect(status()).toBe('1 found.')
    })

    it('waits for the pause again after each key', () => {
      render(<Harness />)

      type('G')
      wait(SEARCH_DELAY_MS - 1)
      type('Ga')
      wait(SEARCH_DELAY_MS - 1)

      expect(useSearch).not.toHaveBeenCalledWith('G', false)
      expect(useSearch).not.toHaveBeenCalledWith('Ga', false)
    })

    it('says that nothing matches', () => {
      render(<Harness />)

      type('zeta')
      wait()

      expect(status()).toBe(NOTHING_MATCHES)
      expect(entries()).toEqual([])
    })

    it('says that it is searching while the service has not answered', () => {
      useSearch.mockReturnValue({ page: undefined, failed: false })
      render(<Harness />)

      fireEvent.click(input())

      expect(status()).toBe(SEARCHING)
    })

    it('says that the list cannot be read', () => {
      useSearch.mockReturnValue({ page: undefined, failed: true })
      render(<Harness />, { wrapper: ToastProvider })

      fireEvent.click(input())

      // Above the entries, and in a toast. The first status of the page is the list's; Radix adds one of its own for the toast.
      expect(screen.getAllByRole('status')[0]).toHaveTextContent(SEARCH_UNAVAILABLE)
      expect(screen.getByRole('alert')).toHaveTextContent(SEARCH_UNAVAILABLE)
    })

    it('says when it lists only the first of many, in the locale of the browser', () => {
      useSearch.mockReturnValue({ page: { options: ALL, total: 1234 }, failed: false })
      render(<Harness />)

      fireEvent.click(input())

      expect(status()).toBe('Only the first 3 of 1,234 are listed: type more to narrow them.')
    })
  })

  describe('choosing', () => {
    it('moves with the arrows, stays at the ends, and names the active entry to a screen reader', () => {
      render(<Harness />)
      fireEvent.click(input())
      const activeName = () => document.getElementById(input().getAttribute('aria-activedescendant') as string)?.textContent

      expect(activeName()).toBe('Alpha')
      expect(key('ArrowUp').defaultPrevented).toBe(true)
      expect(active()).toBe(0)
      expect(key('ArrowDown').defaultPrevented).toBe(true)
      expect(activeName()).toBe('Beta')
      key('ArrowDown')
      key('ArrowDown')
      expect(activeName()).toBe('Gamma')
      key('ArrowUp')
      expect(activeName()).toBe('Beta')
      expect(entries().filter((entry) => entry.getAttribute('aria-selected') === 'true')).toHaveLength(1)
    })

    it('has the first entry active when the down arrow was pressed before anything was listed', () => {
      render(<Harness />)
      type('a')
      key('ArrowDown')

      wait()

      expect(active()).toBe(0)
    })

    it('keeps an entry active when the answer gets shorter under it', () => {
      const { rerender } = render(<Harness />)
      fireEvent.click(input())
      key('ArrowDown')
      key('ArrowDown')
      useSearch.mockReturnValue({ page: { options: ALL.slice(0, 1), total: 1 }, failed: false })

      rerender(<Harness error="Choose one." />)

      expect(names()).toEqual(['Alpha'])
      expect(active()).toBe(0)
    })

    it('keeps the active entry in sight', () => {
      const scrollIntoView = vi.fn()
      Element.prototype.scrollIntoView = scrollIntoView
      render(<Harness />)

      fireEvent.click(input())
      key('ArrowDown')

      expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest' })
      expect(scrollIntoView.mock.contexts.at(-1)).toBe(entries()[1])
      // @ts-expect-error jsdom has none: the test put one there.
      delete Element.prototype.scrollIntoView
    })

    it('starts from the first entry again when the text changes', () => {
      render(<Harness />)
      fireEvent.click(input())
      key('ArrowDown')

      type('a')
      wait()

      expect(active()).toBe(0)
    })

    it('chooses the active entry with Enter, without sending the form', () => {
      const onSelect = vi.fn()
      const onSubmit = vi.fn()
      render(<Harness onSelect={onSelect} onSubmit={onSubmit} />)
      fireEvent.click(input())
      key('ArrowDown')

      expect(key('Enter').defaultPrevented).toBe(true)

      expect(onSelect).toHaveBeenCalledExactlyOnceWith(ALL[1])
      expect(input()).toHaveValue('Beta')
      expect(input()).toHaveAttribute('aria-expanded', 'false')
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('chooses nothing with Enter while nothing is listed, and does not send the form either', () => {
      const onSelect = vi.fn()
      render(<Harness onSelect={onSelect} />)
      type('zeta')

      expect(key('Enter').defaultPrevented).toBe(true)

      expect(onSelect).not.toHaveBeenCalled()
      expect(input()).toHaveValue('zeta')
    })

    it('chooses with a click, which the input does not lose its focus to', () => {
      const onSelect = vi.fn()
      render(<Harness onSelect={onSelect} />)
      fireEvent.click(input())
      const gamma = screen.getByRole('option', { name: 'Gamma' })

      const down = createEvent.mouseDown(gamma)
      fireEvent(gamma, down)
      fireEvent.click(gamma)

      expect(down.defaultPrevented).toBe(true)
      expect(onSelect).toHaveBeenCalledExactlyOnceWith(ALL[2])
      expect(input()).toHaveValue('Gamma')
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    })

    it('puts the chosen name back on Escape, and keeps the key from the form', () => {
      render(<Harness initial={ALL[0] as Option} />)
      type('bet')

      expect(key('Escape').defaultPrevented).toBe(true)

      expect(input()).toHaveValue('Alpha')
      expect(input()).toHaveAttribute('aria-expanded', 'false')
    })

    it('leaves other keys to the input while open', () => {
      render(<Harness />)
      fireEvent.click(input())

      expect(key('a').defaultPrevented).toBe(false)
      expect(key('Tab').defaultPrevented).toBe(false)
      expect(input()).toHaveAttribute('aria-expanded', 'true')
    })

    it('puts the chosen name back and closes when the focus leaves, and says so', () => {
      const onBlur = vi.fn()
      render(<Harness initial={ALL[0] as Option} onBlur={onBlur} />)
      type('bet')

      fireEvent.blur(input())

      expect(input()).toHaveValue('Alpha')
      expect(input()).toHaveAttribute('aria-expanded', 'false')
      expect(onBlur).toHaveBeenCalledTimes(1)
    })

    it('closes when the focus leaves even where nobody listens', () => {
      render(<Harness />)
      fireEvent.click(input())

      fireEvent.blur(input())

      expect(input()).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('refused', () => {
    it('says why, tied to the input', () => {
      render(<Harness error="Choose one." />)

      expect(input()).toHaveAttribute('aria-invalid', 'true')
      expect(input()).toHaveAccessibleDescription('Choose one.')
      expect(screen.getByRole('alert')).toHaveTextContent('Choose one.')
    })

    it('is valid and described by nothing otherwise', () => {
      render(<Harness />)

      expect(input()).toHaveAttribute('aria-invalid', 'false')
      expect(input()).not.toHaveAttribute('aria-describedby')
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  it('hands its input to the ref', () => {
    const ref = createRef<HTMLInputElement>()
    render(<Harness inputRef={ref} />)

    expect(ref.current).toBe(input())
  })

  it('lists the entries inside its own list', () => {
    render(<Harness />)
    fireEvent.click(input())

    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(3)
  })
})

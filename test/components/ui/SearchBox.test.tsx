import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { IconSearch } from '@/components/ui/icons'
import { SearchBox } from '@/components/ui/SearchBox'

import { expectIconButton } from '../../helpers/icons'

describe('SearchBox', () => {
  it('starts with the term the list is showing', () => {
    const { container } = render(<SearchBox label="Search things" value="gandi" onSearch={vi.fn()} />)

    expect(screen.getByRole('search')).toBeInTheDocument()
    expect(screen.getByLabelText('Search things')).toHaveValue('gandi')
    expect(container).toMatchSnapshot()
    expectIconButton(screen.getByRole('button', { name: 'Search things now' }), 'Search things now', IconSearch, 'primary')
  })

  it('searches when it is sent, with the term trimmed, and not on every key', () => {
    const onSearch = vi.fn()
    render(<SearchBox label="Search things" value="" onSearch={onSearch} />)

    fireEvent.change(screen.getByLabelText('Search things'), { target: { value: '  ovh  ' } })
    expect(onSearch).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Search things now' }))
    expect(onSearch.mock.calls).toEqual([['ovh']])
  })

  it('searches for nothing when the field is empty, which shows everything again', () => {
    const onSearch = vi.fn()
    render(<SearchBox label="Search things" value="ovh" onSearch={onSearch} />)

    fireEvent.change(screen.getByLabelText('Search things'), { target: { value: '' } })
    fireEvent.submit(screen.getByRole('search'))

    expect(onSearch.mock.calls).toEqual([['']])
  })

  // jsdom only logs a form that was really submitted, and a real browser would load the page again: the default has to be prevented.
  it('does not let the browser submit the form', () => {
    render(<SearchBox label="Search things" value="" onSearch={vi.fn()} />)
    const submit = createEvent.submit(screen.getByRole('search'))

    fireEvent(screen.getByRole('search'), submit)

    expect(submit.defaultPrevented).toBe(true)
  })
})

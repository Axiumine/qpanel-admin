import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'

import { expectSaveButton, expectSaveOff, expectSaveOn } from '../../helpers/icons'

const form = (button: ReactNode, onSubmit = vi.fn()) =>
  render(
    <form
      aria-label="A form"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <input />
      {button}
    </form>
  )

describe('FormCorner', () => {
  it('holds what leaves a form at the right end of a line', () => {
    render(
      <FormCorner>
        <button type="button">Leave</button>
      </FormCorner>
    )

    const corner = screen.getByRole('button', { name: 'Leave' }).parentElement
    expect(corner).toHaveClass('flex', 'justify-end')
    expect(corner?.childElementCount).toBe(1)
  })
})

describe('SaveButton', () => {
  it('shows the save icon and the word, under a name that says what is saved, at the right of its line', () => {
    form(<SaveButton label="Save new client" />)

    const button = screen.getByRole('button', { name: 'Save new client' })
    expectSaveButton(button, 'Save new client')
    expectSaveOn(button)
  })

  it('submits the form it is in', () => {
    const onSubmit = vi.fn()
    form(<SaveButton label="Save client" />, onSubmit)

    screen.getByRole('button', { name: 'Save client' }).click()

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('passes its props to the button: switched off, it submits nothing', () => {
    const onSubmit = vi.fn()
    form(<SaveButton label="Save client" disabled />, onSubmit)

    const button = screen.getByRole('button', { name: 'Save client' })
    expectSaveOff(button)
    button.click()

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('can be a button that saves without submitting', () => {
    const onSubmit = vi.fn()
    const onClick = vi.fn()
    form(<SaveButton type="button" label="Save linked user" onClick={onClick} />, onSubmit)

    screen.getByRole('button', { name: 'Save linked user' }).click()

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

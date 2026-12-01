import { render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { IconTrash, IconUndo } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'

import { expectOnLineOf, press } from '../../helpers/forms'
import { expectIconButton } from '../../helpers/icons'

const Secret = ({ stored }: { stored: boolean }) => {
  const [removing, setRemoving] = useState(false)

  return (
    <form>
      <RemovableSecret noun="token" stored={stored} removing={removing} onRemoving={setRemoving}>
        {(remove) => <TextField label="Token" beside={remove} />}
      </RemovableSecret>
    </form>
  )
}

describe('RemovableSecret', () => {
  it('gives the field a button that removes the stored secret, on the field’s own line', () => {
    render(<Secret stored />)

    const button = screen.getByRole('button', { name: 'Remove token' })
    expectOnLineOf(button, screen.getByLabelText('Token'))
    expect(button).toHaveAttribute('type', 'button')
    expectIconButton(button, 'Remove token', IconTrash)
  })

  it('gives the field no button where nothing is stored', () => {
    render(<Secret stored={false} />)

    expect(screen.getByLabelText('Token')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Token').previousElementSibling?.tagName).toBe('LABEL')
  })

  it('says the secret will be removed, in the place of the field, until that is taken back', () => {
    render(<Secret stored />)

    press('Remove token')

    expect(screen.queryByLabelText('Token')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('The token will be removed when you save.')
    expectIconButton(screen.getByRole('button', { name: 'Keep token' }), 'Keep token', IconUndo)

    press('Keep token')

    expect(screen.getByLabelText('Token')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

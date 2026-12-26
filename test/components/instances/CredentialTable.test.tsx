import { fireEvent, render, screen, within } from '@testing-library/react'
import { Provider as UrqlProvider } from 'urql'
import { describe, expect, it } from 'vitest'

import type { ListedCredential } from '@/components/instances/CredentialTable'
import { CredentialTable } from '@/components/instances/CredentialTable'
import { ToastProvider } from '@/components/ui/ToastProvider'

import { cellsOf, columnsOf, credentialRow } from '../../helpers/credentials'
import { stubGraphQL } from '../../helpers/graphql'
import { clientWithSpy } from '../../helpers/render'
import { pressHeader } from '../../helpers/sorting'

interface Row extends ListedCredential {
  readonly place: string
}

const row = (number: number, overrides: Partial<Row> = {}): Row => ({
  id: `usr-${String(number)}`,
  username: `app${String(number)}`,
  roles: [],
  unknownRoles: [],
  secretId: `sec-${String(number)}`,
  place: `place ${String(number)}`,
  ...overrides
})

const ROWS = [row(1, { roles: ['a', 'c'], notes: 'First.' }), row(2, { roles: ['ab'], secretId: null }), row(3)]

/** The table with a column of its own, an action on every line, the second line in an editor and a problem under the third. */
const mount = (rows: readonly Row[] = ROWS, connectionsOpen?: boolean) =>
  render(
    <UrqlProvider value={clientWithSpy().client}>
      <CredentialTable
        label="Credentials"
        kind="user"
        rows={rows}
        nameOf={(credential) => `${credential.username} there`}
        columns={[{ header: 'Place', value: (credential) => credential.place, cell: (credential) => credential.place }]}
        actions={(credential) => <button type="button">{`Act on ${credential.username}`}</button>}
        editor={(credential) => (credential.id === 'usr-2' ? <p>The editor</p> : null)}
        problem={{ id: 'usr-3', message: 'It was refused.' }}
        {...(connectionsOpen === undefined ? {} : { connectionsOpen })}
      />
    </UrqlProvider>,
    { wrapper: ToastProvider }
  )

describe('CredentialTable', () => {
  it('draws a line for each credential, an editor in the place of one and a sentence under one, each across the table', () => {
    const { container } = mount()
    const table = screen.getByRole('table', { name: 'Credentials' })

    expect(columnsOf(table)).toEqual(['User', 'Roles', 'Password', 'Place', 'Notes', 'Actions'])
    expect(cellsOf(credentialRow('app1'))).toEqual(['app1', 'ac', '********', 'place 1', 'First.', 'Act on app1'])
    expect(within(credentialRow('app1')).getByRole('group', { name: 'Password of app1 there' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show connection of app1 there' })).toBeInTheDocument()
    expect(screen.queryByRole('rowheader', { name: 'app2' })).not.toBeInTheDocument()
    expect(screen.getByText('The editor').closest('td')).toHaveAttribute('colspan', '6')
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('It was refused.')
    expect(alert.closest('td')).toHaveAttribute('colspan', '6')
    expect(alert.closest('tr')?.previousElementSibling).toBe(credentialRow('app3'))
    expect(container).toMatchSnapshot()
  })

  it('keeps every connection panel closed until it is asked for', () => {
    mount()

    expect(screen.queryByRole('region', { name: /^Connection of / })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Hide connection of / })).not.toBeInTheDocument()
  })

  it('starts each line with its connection panel open where it is asked to, and closes them one at a time', () => {
    stubGraphQL({ AppDatabaseUserConnection: { pending: true } })
    mount(ROWS, true)

    // The second line is in the editor: it has no panel.
    expect(screen.getAllByRole('region', { name: /^Connection of / }).map((panel) => panel.getAttribute('aria-label'))).toEqual([
      'Connection of app1 there',
      'Connection of app3 there'
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Hide connection of app1 there' }))

    expect(screen.queryByRole('region', { name: 'Connection of app1 there' })).not.toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Connection of app3 there' })).toBeInTheDocument()
  })

  it('has no column for notes where no line has any', () => {
    mount([row(1), row(3, { notes: '' })])

    expect(columnsOf(screen.getByRole('table', { name: 'Credentials' }))).toEqual([
      'User',
      'Roles',
      'Password',
      'Place',
      'Actions'
    ])
  })

  it('sorts by the roles as one text with its commas, in which "a, c" comes before "ab"', () => {
    mount([row(4, { roles: ['ab'] }), row(5, { roles: ['a', 'c'] })])
    const table = screen.getByRole('table', { name: 'Credentials' })

    pressHeader(table, 'Roles')

    expect(
      within(table)
        .getAllByRole('rowheader')
        .map((header) => header.textContent)
    ).toEqual(['app5', 'app4'])
  })

  it('keeps each line one line: no cell wraps, and a long username or note is cut, whole in its tooltip', () => {
    mount([row(1, { username: 'a-rather-long-username', notes: 'A note\nof two lines.' })])
    const [user, , , , notes] = [...credentialRow('a-rather-long-username').children]

    for (const cell of credentialRow('a-rather-long-username').children) expect(cell).toHaveClass('whitespace-nowrap')
    expect(user?.firstElementChild).toHaveClass('truncate')
    expect(user?.firstElementChild).toHaveAttribute('title', 'a-rather-long-username')
    expect(notes?.firstElementChild).toHaveClass('truncate', 'italic')
    expect(notes?.firstElementChild).toHaveAttribute('title', 'A note\nof two lines.')
  })

  it('shares its width between the columns of text, so that all are in sight, and gives the password and the buttons their own', () => {
    mount([row(1, { notes: 'First.' })])
    const [user, roles, password, place, notes, actions] = [...credentialRow('app1').children]

    expect(screen.getByRole('table', { name: 'Credentials' })).toHaveClass('w-full', 'text-xs', '@3xl:text-sm')
    // The username, which tells the lines apart, and the roles, which say what the user may do, take more than the others.
    expect(user).toHaveClass('w-[26%]', 'max-w-0', 'px-2', 'font-semibold')
    // The roles never get narrower than the count of those not drawn.
    expect(roles).toHaveClass('w-[31%]', 'max-w-0', 'min-w-16')
    for (const cell of [roles, place, notes]) expect(cell).toHaveClass('max-w-0', 'px-2', '@3xl:px-3')
    for (const cell of [place, notes]) expect(cell).toHaveClass('w-[18%]')
    expect(password).toHaveClass('px-2', '@3xl:px-3')
    expect(password).not.toHaveClass('max-w-0')
    expect(actions).toHaveClass('w-px')
    expect(actions).not.toHaveClass('max-w-0')
  })

  it('gives a column the room it asks for', () => {
    render(
      <UrqlProvider value={clientWithSpy().client}>
        <CredentialTable
          label="Credentials"
          kind="user"
          rows={[row(1)]}
          nameOf={(credential) => credential.username}
          columns={[{ header: 'Place', sizing: 'w-[30%]', value: () => null, cell: (credential) => credential.place }]}
          actions={() => null}
          problem={null}
        />
      </UrqlProvider>,
      { wrapper: ToastProvider }
    )

    const place = within(credentialRow('app1')).getByText('place 1')
    expect(place).toHaveClass('w-[30%]')
    expect(place).not.toHaveClass('max-w-0', 'w-[18%]')
  })

  it('keeps the buttons at the right edge of what is seen of the table, which scrolls sideways', () => {
    mount()
    const table = screen.getByRole('table', { name: 'Credentials' })
    const edge = ['sticky', 'right-0', 'bg-surface']

    expect(table.parentElement).toHaveClass('@container', 'overflow-x-auto')
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toHaveClass(...edge)
    expect(credentialRow('app1').lastElementChild).toHaveClass(...edge)
    expect(credentialRow('app1').firstElementChild).not.toHaveClass('sticky')
  })

  it('keeps what stands across the table as wide as what is seen of it: an editor, a refusal and a connection panel', () => {
    mount()
    const seen = ['sticky', 'left-3', 'w-[calc(100cqw-1.5rem)]']
    const across = (element: HTMLElement) => {
      expect(element.parentElement).toHaveClass(...seen)
      expect(element.parentElement?.parentElement).toHaveAttribute('colspan', '6')
    }

    fireEvent.click(screen.getByRole('button', { name: 'Show connection of app1 there' }))

    across(screen.getByText('The editor'))
    across(screen.getByRole('alert'))
    across(screen.getByRole('region', { name: 'Connection of app1 there' }))
  })

  const type = (name: string, value: string) => {
    fireEvent.change(screen.getByLabelText(`Filter ${name}`), { target: { value } })
  }
  const users = () => screen.queryAllByRole('rowheader').map((header) => header.textContent)

  it.each([
    ['User', 'APP3', ['app3']],
    ['Roles', 'c', ['app1']],
    ['Password', 'Set', ['app1', 'app3']],
    ['Password', 'Not set', []],
    ['Place', 'place 1', ['app1']],
    ['Notes', 'first', ['app1']]
  ])('keeps the lines that pass the filter %s "%s", and the one in the editor', (name, value, kept) => {
    mount()

    type(name, value)

    expect(users()).toEqual(kept)
    expect(screen.getByText('The editor')).toBeInTheDocument()
  })

  it('offers whether a password is stored and nothing of one, with no filter for the buttons', () => {
    mount()

    expect(
      within(screen.getByLabelText('Filter Password'))
        .getAllByRole('option')
        .map((option) => option.getAttribute('label'))
    ).toEqual(['All', 'Not set', 'Set'])
    expect(screen.queryByLabelText('Filter Actions')).not.toBeInTheDocument()
  })
})

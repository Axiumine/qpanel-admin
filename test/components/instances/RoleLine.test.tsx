import { act, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { RoleLine } from '@/components/instances/RoleLine'
import { IconWarning } from '@/components/ui/icons'

import { markupOf } from '../../helpers/icons'

const mount = (unknown: readonly string[]) =>
  render(<RoleLine label="Roles of app" roles={['read', 'mine']} unknown={unknown} />)

const list = () => screen.getByRole('list', { name: 'Roles of app' })
const items = () => within(list()).getAllByRole('listitem')
/** The box the chips and the count stand in: the room there is for them. */
const room = () => list().parentElement as HTMLElement

const DRAWN = 'mr-1 shrink-0'
const LEFT_OUT = 'pointer-events-none absolute top-0 left-0 opacity-0'
const classes = () => items().map((item) => item.className)

describe('RoleLine', () => {
  it('writes the roles on one line, every one of them where nothing is laid out, and says them all in its tooltip', () => {
    const { container } = mount([])

    expect(items().map((item) => item.textContent)).toEqual(['read', 'mine'])
    expect(classes()).toEqual([DRAWN, DRAWN])
    expect(room()).toHaveClass('relative', 'min-w-0', 'flex-1', 'overflow-hidden')
    // No count: every chip is drawn.
    expect(list().nextElementSibling).toBeNull()
    expect(room().parentElement).toHaveAttribute('title', 'read, mine')
    expect(screen.getByText('mine')).toHaveClass('border-line', 'bg-canvas')
    // No sign: the catalogue knows every one.
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.queryByText('Not in the catalogue')).not.toBeInTheDocument()
  })

  it('marks a role the catalogue does not know, in colour, in words and in the tooltip, with a sign in front of the line', () => {
    mount(['mine'])

    expect(items().map((item) => item.textContent)).toEqual(['read', 'mineNot in the catalogue'])
    expect(room().parentElement).toHaveAttribute('title', 'read, mine (not in the catalogue)')
    expect(screen.getByText('mine')).toHaveClass('border-warning', 'bg-warning')
    expect(screen.getByText('read')).toHaveClass('border-line', 'bg-canvas')
    expect(screen.getByText('Not in the catalogue')).toHaveClass('sr-only')
    // In front of the chips, so that the count cannot hide it.
    // The sign keeps its size however narrow the line gets.
    expect(room().previousElementSibling).toHaveClass('shrink-0')
    expect(room().previousElementSibling?.innerHTML).toBe(markupOf(IconWarning))
  })
})

describe('RoleLine, in a room of a given width', () => {
  /** How wide each chip is, by its role, and the room for them. */
  const CHIPS: Record<string, number> = { read: 40, mine: 30, backup: 50 }
  const ROLES = ['read', 'mine', 'backup']
  let width = 0
  let watched: Element[] = []
  let resize: () => void = () => undefined
  const disconnect = vi.fn()

  beforeEach(() => {
    watched = []
    disconnect.mockClear()
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return { width: this.tagName === 'LI' ? CHIPS[this.querySelector('code')?.textContent ?? ''] : width } as DOMRect
    })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback
        }
        observe(element: Element) {
          watched.push(element)
        }
        disconnect = disconnect
      }
    )
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  const mountIn = (given: number, roles: readonly string[] = ROLES) => {
    width = given
    return render(<RoleLine label="Roles of app" roles={roles} unknown={[]} />)
  }

  const count = () => list().nextElementSibling

  it('draws every chip where all of them just fit, with no count', () => {
    // 40, 30 and 50, with 4 between two of them.
    mountIn(128)

    expect(classes()).toEqual([DRAWN, DRAWN, DRAWN])
    expect(count()).toBeNull()
  })

  it.each([
    // 40 + 4 + 30 + 4, and 28 for the count.
    ['two and the count just fit', 106, [DRAWN, DRAWN, LEFT_OUT], '+1'],
    ['a pixel short of that', 105, [DRAWN, LEFT_OUT, LEFT_OUT], '+2'],
    // 40 + 4, and 28 for the count.
    ['one and the count just fit', 72, [DRAWN, LEFT_OUT, LEFT_OUT], '+2'],
    ['no chip fits beside the count', 71, [LEFT_OUT, LEFT_OUT, LEFT_OUT], '+3']
  ])('draws only whole chips and counts the others: %s', (_, given, drawn, more) => {
    mountIn(given)

    expect(classes()).toEqual(drawn)
    expect(count()).toHaveTextContent(more)
    // For the eye only: the list a screen reader reads still says every role, as the tooltip does.
    expect(count()).toHaveAttribute('aria-hidden', 'true')
    expect(count()).toHaveClass('w-7', 'shrink-0')
    expect(items().map((item) => item.textContent)).toEqual(ROLES)
    expect(room().parentElement).toHaveAttribute('title', 'read, mine, backup')
  })

  it('counts again when the room or a chip changes its size', () => {
    mountIn(128)

    expect(watched).toEqual([room(), ...items()])

    width = 72
    act(() => {
      resize()
    })

    expect(classes()).toEqual([DRAWN, LEFT_OUT, LEFT_OUT])
    expect(count()).toHaveTextContent('+2')
  })

  it('counts the new roles when they change, and stops watching the old ones', () => {
    const { rerender, unmount } = mountIn(128, ['read'])

    rerender(<RoleLine label="Roles of app" roles={ROLES} unknown={[]} />)

    expect(classes()).toEqual([DRAWN, DRAWN, DRAWN])
    expect(count()).toBeNull()
    expect(disconnect).toHaveBeenCalledTimes(1)
    expect(watched.slice(-4)).toEqual([room(), ...items()])

    unmount()

    expect(disconnect).toHaveBeenCalledTimes(2)
  })
})

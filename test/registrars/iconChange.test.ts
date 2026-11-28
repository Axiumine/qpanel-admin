import { describe, expect, it } from 'vitest'

import type { IconChange } from '@/registrars/iconChange'
import { iconVariables, shownIcon } from '@/registrars/iconChange'

const icon = { mime: 'image/png', base64: 'AQID' }
const SAVED = 'data:image/webp;base64,AAAA'

const keep: IconChange = { kind: 'keep' }
const remove: IconChange = { kind: 'remove' }
const replace: IconChange = { kind: 'replace', icon }

describe('shownIcon', () => {
  it('draws the file chosen, whatever was saved', () => {
    expect(shownIcon(replace, SAVED)).toBe('data:image/png;base64,AQID')
    expect(shownIcon(replace, null)).toBe('data:image/png;base64,AQID')
  })

  it('draws nothing once the icon is removed, whatever was saved', () => {
    expect(shownIcon(remove, SAVED)).toBeNull()
    expect(shownIcon(remove, null)).toBeNull()
  })

  it('draws the saved icon, or none, when nothing was done', () => {
    expect(shownIcon(keep, SAVED)).toBe(SAVED)
    expect(shownIcon(keep, null)).toBeNull()
  })
})

describe('iconVariables', () => {
  it('sends the file when one was chosen', () => {
    expect(iconVariables(replace)).toStrictEqual({ icon })
  })

  it('sends a null, which removes the icon', () => {
    expect(iconVariables(remove)).toStrictEqual({ icon: null })
  })

  // Absent is "leave the icon alone": a `null` here would delete every saved icon on every edit.
  it('sends no key at all when nothing was done', () => {
    expect(iconVariables(keep)).toStrictEqual({})
    expect('icon' in iconVariables(keep)).toBe(false)
  })
})

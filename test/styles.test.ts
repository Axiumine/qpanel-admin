import { readdirSync, readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

const css = readFileSync('src/styles.css', 'utf8')

describe('the look of a refused field', () => {
  it('is a red border on a light yellow ground, for a control and for the box of a group', () => {
    expect(css).toContain('--color-invalid: #fff8d6;')
    expect(css).toContain(`[aria-invalid='true'],
[data-invalid] {
  border: 1px solid var(--color-danger);
  background-color: var(--color-invalid);
}`)
    expect(css).toContain(`input[type='checkbox'][aria-invalid='true'] {
  outline: 2px solid var(--color-danger);`)
  })

  it('is in no cascade layer, so that it wins over the utilities of a control', () => {
    expect(css).not.toContain('@layer')
  })

  it('is drawn by that rule alone: no component draws its own', () => {
    const own = readdirSync('src', { recursive: true, encoding: 'utf8' })
      .filter((path) => path.endsWith('.tsx'))
      .filter((path) => readFileSync(`src/${path}`, 'utf8').includes('aria-invalid:'))

    expect(own).toEqual([])
  })
})

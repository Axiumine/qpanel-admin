import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const file = (path: string) => readFileSync(join(import.meta.dirname, '..', path))

describe('the favicon', () => {
  it('is named by the page as an ICO and as an SVG, both among the files Vite serves as they are', () => {
    const links = [
      ...file('index.html')
        .toString()
        .matchAll(/<link rel="icon" href="\/([^"]+)"/gu)
    ].map((match) => match[1])

    expect(links).toEqual(['favicon.ico', 'favicon.svg'])
    for (const name of links) expect(file(`public/${String(name)}`).length).toBeGreaterThan(0)
  })

  it('has the sizes of a tab, a bookmark and a shortcut in the ICO', () => {
    const icon = file('public/favicon.ico')

    // The header of an ICO: reserved, type 1, the number of images, then 16 bytes for each, which start with its width and height.
    expect([icon.readUInt16LE(0), icon.readUInt16LE(2), icon.readUInt16LE(4)]).toEqual([0, 1, 3])
    expect([0, 1, 2].map((image) => [icon.readUInt8(6 + image * 16), icon.readUInt8(7 + image * 16)])).toEqual([
      [16, 16],
      [32, 32],
      [48, 48]
    ])
  })

  it('is drawn in the brand colour', () => {
    expect(file('public/favicon.svg').toString()).toContain('fill="#2563eb"')
  })
})

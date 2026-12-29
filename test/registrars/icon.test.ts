import { describe, expect, it, vi } from 'vitest'

import {
  ICON_MAX_BYTES,
  ICON_MIME_TYPES,
  ICON_TOO_LARGE,
  ICON_UNREADABLE,
  ICON_WRONG_TYPE,
  iconDataUrl,
  iconProblem,
  prepareIcon,
  readIcon
} from '@/registrars/icon'

import { fileOf, stubCanvas, stubFailingFileReader, stubImage } from '../helpers/files'

describe('the limits of an icon', () => {
  it('are the four formats the service reads, and 128 KB', () => {
    expect(ICON_MIME_TYPES).toEqual(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])
    expect(ICON_MAX_BYTES).toBe(131_072)
  })

  it('have a sentence each', () => {
    expect(ICON_WRONG_TYPE).toBe('The icon must be a PNG, JPEG, WebP or SVG image.')
    expect(ICON_TOO_LARGE).toBe('The icon must be 128 KB or smaller.')
    expect(ICON_UNREADABLE).toBe('The icon could not be read. Choose the file again.')
  })
})

describe('iconProblem', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'])('accepts %s', (type) => {
    expect(iconProblem({ type, size: 1 })).toBeNull()
  })

  it.each(['image/svg', 'image/gif', 'image/avif', 'application/pdf', 'text/plain', '', 'IMAGE/PNG', 'image/png '])(
    'refuses the type "%s"',
    (type) => {
      expect(iconProblem({ type, size: 1 })).toBe(ICON_WRONG_TYPE)
    }
  )

  it('accepts a file of exactly 128 KB and refuses one byte more', () => {
    expect(iconProblem({ type: 'image/png', size: 131_072 })).toBeNull()
    expect(iconProblem({ type: 'image/png', size: 131_073 })).toBe(ICON_TOO_LARGE)
  })

  it('accepts an empty file here: the service refuses it for having no magic bytes', () => {
    expect(iconProblem({ type: 'image/png', size: 0 })).toBeNull()
  })

  it('checks the type before the size', () => {
    expect(iconProblem({ type: 'image/gif', size: 10_000_000 })).toBe(ICON_WRONG_TYPE)
  })
})

describe('iconDataUrl', () => {
  it('is the data URL the service answers with', () => {
    expect(iconDataUrl({ mime: 'image/webp', base64: 'AQID' })).toBe('data:image/webp;base64,AQID')
  })
})

describe('readIcon', () => {
  it('answers the type of the file and its bytes in base64, padding included', async () => {
    const file = (bytes: number[]) => new File([new Uint8Array(bytes)], 'icon', { type: 'image/png' })

    await expect(readIcon(file([1, 2, 3]))).resolves.toEqual({ mime: 'image/png', base64: 'AQID' })
    await expect(readIcon(file([1, 2]))).resolves.toEqual({ mime: 'image/png', base64: 'AQI=' })
    await expect(readIcon(file([1]))).resolves.toEqual({ mime: 'image/png', base64: 'AQ==' })
    await expect(readIcon(file([]))).resolves.toEqual({ mime: 'image/png', base64: '' })
  })

  it.each([
    ['image/png', [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 'image/jpeg'],
    ['image/jpeg', [0xff, 0xd8, 0xff, 0xe0], 'image/png'],
    ['image/webp', [0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00], 'image/png']
  ])('answers %s for those bytes, whatever the name of the file says', async (mime, bytes, named) => {
    await expect(readIcon(new File([new Uint8Array(bytes)], 'icon', { type: named }))).resolves.toHaveProperty('mime', mime)
  })

  it('keeps the type the browser gave the file', async () => {
    await expect(readIcon(fileOf('image/webp', 3))).resolves.toMatchObject({ mime: 'image/webp' })
  })

  it('fails with the reader error when the file cannot be read', async () => {
    stubFailingFileReader()

    await expect(readIcon(fileOf('image/png', 3))).rejects.toMatchObject({ name: 'Error', message: 'gone' })
  })
})

describe('prepareIcon', () => {
  const cut = (size: number, type = 'image/png') => new Blob([new Uint8Array(size).fill(4)], { type })

  it('answers a square image as it was chosen', async () => {
    stubImage(8, 8)

    await expect(prepareIcon(new File([new Uint8Array([1, 2, 3])], 'icon', { type: 'image/jpeg' }))).resolves.toStrictEqual({
      icon: { mime: 'image/jpeg', base64: 'AQID' }
    })
  })

  it('answers an SVG as it was chosen', async () => {
    const file = new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'logo.svg', { type: 'image/svg+xml' })

    await expect(prepareIcon(file)).resolves.toStrictEqual({
      icon: { mime: 'image/svg+xml', base64: 'PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=' }
    })
  })

  it('says it could not read an SVG that is not one', async () => {
    const file = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' })

    await expect(prepareIcon(file)).resolves.toStrictEqual({ problem: ICON_UNREADABLE })
  })

  it('answers the cut image of one that is not square, with the type the browser produced', async () => {
    stubImage(30, 20)
    stubCanvas({ encoded: cut(3) })

    await expect(prepareIcon(fileOf('image/webp', 10))).resolves.toStrictEqual({
      icon: { mime: 'image/png', base64: 'BAQE' }
    })
  })

  it.each([
    ['a type that is no icon', 'image/gif', 10, ICON_WRONG_TYPE],
    ['a file over 128 KB', 'image/png', ICON_MAX_BYTES + 1, ICON_TOO_LARGE]
  ])('refuses %s without decoding it', async (_label, type, size, problem) => {
    const { decode } = stubImage(30, 20)

    await expect(prepareIcon(fileOf(type, size))).resolves.toStrictEqual({ problem })
    expect(decode).not.toHaveBeenCalled()
  })

  it('accepts a cut image of exactly 128 KB, and refuses one byte more without reading it', async () => {
    stubImage(30, 20)
    stubCanvas({ encoded: cut(ICON_MAX_BYTES) })
    await expect(prepareIcon(fileOf('image/png', 10))).resolves.toHaveProperty('icon.mime', 'image/png')

    stubCanvas({ encoded: cut(ICON_MAX_BYTES + 1) })
    const read = vi.spyOn(FileReader.prototype, 'readAsDataURL')

    await expect(prepareIcon(fileOf('image/png', 10))).resolves.toStrictEqual({ problem: ICON_TOO_LARGE })
    expect(read).not.toHaveBeenCalled()
  })

  it('refuses a cut image the browser encoded as a type that is no icon', async () => {
    stubImage(30, 20)
    stubCanvas({ encoded: cut(3, 'image/bmp') })

    await expect(prepareIcon(fileOf('image/png', 10))).resolves.toStrictEqual({ problem: ICON_WRONG_TYPE })
  })

  it('says it could not read a file that is not an image', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new DOMException('not an image')))

    await expect(prepareIcon(fileOf('image/png', 10))).resolves.toStrictEqual({ problem: ICON_UNREADABLE })
  })

  it.each([
    ['gives no drawing context', { encoded: null, context: null }],
    ['cannot encode the square', { encoded: null }]
  ])('says it could not read an image when the browser %s', async (_label, canvas) => {
    stubImage(30, 20)
    stubCanvas(canvas)

    await expect(prepareIcon(fileOf('image/png', 10))).resolves.toStrictEqual({ problem: ICON_UNREADABLE })
  })

  it('says it could not read a file the reader fails on', async () => {
    stubImage(8, 8)
    stubFailingFileReader()

    await expect(prepareIcon(fileOf('image/png', 10))).resolves.toStrictEqual({ problem: ICON_UNREADABLE })
  })
})

import { describe, expect, it, vi } from 'vitest'

import { ICON_CUT_FAILED, ICON_CUT_QUALITY, ICON_SVG_FAILED, squareIcon } from '@/registrars/squareIcon'

import { fileOf, stubCanvas, stubImage } from '../helpers/files'

const CUT = new Blob([new Uint8Array([4, 5, 6])], { type: 'image/png' })

describe('the constants of a cut image', () => {
  it('encode at 0.92 and say what failed', () => {
    expect(ICON_CUT_QUALITY).toBe(0.92)
    expect(ICON_CUT_FAILED).toBe('The browser could not cut the image.')
    expect(ICON_SVG_FAILED).toBe('The file is not an SVG image a browser can draw.')
  })
})

describe('squareIcon', () => {
  it('decodes the file itself', async () => {
    const { decode } = stubImage(8, 8)
    const file = fileOf('image/png', 3)

    await squareIcon(file)

    expect(decode.mock.calls).toEqual([[file]])
  })

  it('answers a square image as the file itself, drawn and encoded by nobody, and lets go of it', async () => {
    const { image } = stubImage(8, 8)
    const canvas = stubCanvas({ encoded: CUT })
    const file = fileOf('image/png', 3)

    await expect(squareIcon(file)).resolves.toBe(file)

    expect(canvas.getContext).not.toHaveBeenCalled()
    expect(canvas.toBlob).not.toHaveBeenCalled()
    expect(image.close).toHaveBeenCalledTimes(1)
  })

  // The numbers: width, height, then where the square starts and its side.
  it.each([
    ['a wide image', 30, 20, 5, 0, 20],
    ['a tall image', 20, 30, 0, 5, 20],
    ['a wide image with an odd margin', 31, 20, 5, 0, 20],
    ['a tall image with an odd margin', 20, 31, 0, 5, 20],
    ['an image one pixel wider than high', 21, 20, 0, 0, 20],
    ['an image one pixel higher than wide', 20, 21, 0, 0, 20]
  ])('cuts the centre of %s, without scaling it', async (_label, width, height, left, top, side) => {
    const { image } = stubImage(width, height)
    const canvas = stubCanvas({ encoded: CUT })

    await expect(squareIcon(fileOf('image/png', 3))).resolves.toBe(CUT)

    expect(canvas.getContext.mock.calls).toEqual([['2d']])
    expect(canvas.drawImage.mock.calls).toEqual([[image, left, top, side, side, 0, 0, side, side]])
    expect(canvas.canvases.map((element) => [element.width, element.height])).toEqual([[side, side]])
    expect(image.close).toHaveBeenCalledTimes(1)
  })

  it.each(['image/png', 'image/jpeg', 'image/webp'])('asks for a cut %s in the same type, at the quality', async (type) => {
    stubImage(30, 20)
    const canvas = stubCanvas({ encoded: CUT })

    await squareIcon(fileOf(type, 3))

    expect(canvas.toBlob.mock.calls).toEqual([[expect.any(Function), type, 0.92]])
  })

  it('answers what the browser produced, whatever type was asked for', async () => {
    stubImage(30, 20)
    stubCanvas({ encoded: CUT })

    await expect(squareIcon(fileOf('image/webp', 3))).resolves.toHaveProperty('type', 'image/png')
  })

  it('lets go of the image only once it is drawn', async () => {
    const { image } = stubImage(30, 20)
    const canvas = stubCanvas({ encoded: CUT })

    await squareIcon(fileOf('image/png', 3))

    expect(canvas.drawImage.mock.invocationCallOrder[0]).toBeLessThan(Number(image.close.mock.invocationCallOrder[0]))
  })

  it('fails when the browser gives no drawing context, and lets go of the image', async () => {
    const { image } = stubImage(30, 20)
    const canvas = stubCanvas({ encoded: CUT, context: null })

    await expect(squareIcon(fileOf('image/png', 3))).rejects.toThrow(ICON_CUT_FAILED)

    expect(canvas.toBlob).not.toHaveBeenCalled()
    expect(image.close).toHaveBeenCalledTimes(1)
  })

  it('fails when the browser cannot encode the square, and lets go of the image', async () => {
    const { image } = stubImage(30, 20)
    stubCanvas({ encoded: null })

    await expect(squareIcon(fileOf('image/png', 3))).rejects.toThrow(ICON_CUT_FAILED)

    expect(image.close).toHaveBeenCalledTimes(1)
  })

  it('fails with the decoder error when the file is not an image', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new DOMException('not an image')))

    await expect(squareIcon(fileOf('image/png', 3))).rejects.toMatchObject({ message: 'not an image' })
  })
})

describe('squareIcon of an SVG', () => {
  const svgFile = (text: string) => new File([text], 'logo.svg', { type: 'image/svg+xml' })
  const NS = 'http://www.w3.org/2000/svg'

  it('answers the file itself, whatever its shape, decoded and drawn by nobody', async () => {
    const { decode } = stubImage(30, 20)
    const canvas = stubCanvas({ encoded: CUT })
    const file = svgFile(`<?xml version="1.0"?><svg xmlns="${NS}" width="30" height="20"/>`)

    await expect(squareIcon(file)).resolves.toBe(file)

    expect(decode).not.toHaveBeenCalled()
    expect(canvas.getContext).not.toHaveBeenCalled()
  })

  it.each([
    ['text that is no XML', 'nope'],
    ['a file that is not well formed', `<svg xmlns="${NS}"><g></svg>`],
    ['an svg with no namespace', '<svg/>'],
    ['another element of the SVG namespace', `<g xmlns="${NS}"/>`],
    ['a parser error left inside the root, as some browsers do', `<svg xmlns="${NS}"><parsererror/></svg>`]
  ])('refuses %s', async (_label, text) => {
    await expect(squareIcon(svgFile(text))).rejects.toThrow(ICON_SVG_FAILED)
  })
})

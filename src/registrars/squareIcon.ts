/** The quality a cut JPEG or WebP is encoded at. PNG is lossless, and the browser ignores the number for it. */
export const ICON_CUT_QUALITY = 0.92

export const ICON_CUT_FAILED = 'The browser could not cut the image.'
export const ICON_SVG_FAILED = 'The file is not an SVG image a browser can draw.'

const SVG_TYPE = 'image/svg+xml'
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

/**
 * The chosen SVG file itself, once it is one an `<img>` draws: well formed, with an `svg` root in the SVG namespace. A broken file
 * parses into a `parsererror`, as the root or inside it, depending on the browser. `DOMParser` runs no script and loads nothing.
 */
const drawableSvg = async (file: File): Promise<Blob> => {
  const drawing = new DOMParser().parseFromString(await file.text(), SVG_TYPE)
  const root = drawing.documentElement

  if (root.namespaceURI !== SVG_NAMESPACE || root.nodeName !== 'svg' || drawing.getElementsByTagName('parsererror').length > 0) {
    throw new Error(ICON_SVG_FAILED)
  }

  return file
}

/** The centred square of side `side` of an image, drawn on a canvas of its own and encoded as `type`. No pixel is scaled. */
const cutCentre = (image: ImageBitmap, side: number, type: string): Promise<Blob> => {
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side

  const context = canvas.getContext('2d')

  if (context === null) throw new Error(ICON_CUT_FAILED)

  // Whole pixels: where the two margins cannot be equal, the one after the square is the wider by one.
  const left = Math.floor((image.width - side) / 2)
  const top = Math.floor((image.height - side) / 2)

  context.drawImage(image, left, top, side, side, 0, 0, side, side)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) reject(new Error(ICON_CUT_FAILED))
        else resolve(blob)
      },
      type,
      ICON_CUT_QUALITY
    )
  })
}

/**
 * The image of a chosen file as a square. An SVG is a drawing and not pixels: it is never cut, whatever its shape, and the `<img>`
 * that draws it fits it in (`object-contain`). A square one is the file itself, byte for byte. Any other is cut to the centred square
 * whose side is its shorter one, and encoded again in the file's type, with its transparency. ⚠️ The answer's `type` is what the
 * browser produced, which is PNG where it cannot encode the type asked for (WebP, in some): read the type from the answer.
 *
 * It fails when the browser cannot decode the file as an image, or cannot draw or encode the square.
 *
 * `createImageBitmap` decodes the file as it is, with no `blob:` or `data:` address for the Content-Security-Policy to refuse.
 */
export const squareIcon = async (file: File): Promise<Blob> => {
  if (file.type === SVG_TYPE) return drawableSvg(file)

  const image = await createImageBitmap(file)

  try {
    if (image.width === image.height) return file

    return await cutCentre(image, Math.min(image.width, image.height), file.type)
  } finally {
    image.close()
  }
}

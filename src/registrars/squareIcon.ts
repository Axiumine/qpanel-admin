/** The quality a cut JPEG or WebP is encoded at. PNG is lossless, and the browser ignores the number for it. */
export const ICON_CUT_QUALITY = 0.92

export const ICON_CUT_FAILED = 'The browser could not cut the image.'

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
 * The image of a chosen file as a square. A square one is the file itself, byte for byte. Any other is cut to the centred square
 * whose side is its shorter one, and encoded again in the file's type, with its transparency. ⚠️ The answer's `type` is what the
 * browser produced, which is PNG where it cannot encode the type asked for (WebP, in some): read the type from the answer.
 *
 * It fails when the browser cannot decode the file as an image, or cannot draw or encode the square.
 *
 * `createImageBitmap` decodes the file as it is, with no `blob:` or `data:` address for the Content-Security-Policy to refuse.
 */
export const squareIcon = async (file: File): Promise<Blob> => {
  const image = await createImageBitmap(file)

  try {
    if (image.width === image.height) return file

    return await cutCentre(image, Math.min(image.width, image.height), file.type)
  } finally {
    image.close()
  }
}

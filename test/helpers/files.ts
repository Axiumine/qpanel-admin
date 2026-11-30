import { fireEvent, screen } from '@testing-library/react'
import { vi } from 'vitest'

/** A file of `size` bytes, each `fill`. jsdom reads it like a browser reads one from disk. */
export const fileOf = (type: string, size: number, fill = 1, name = 'file'): File =>
  new File([new Uint8Array(size).fill(fill)], name, { type })

/** Chooses files in the file input with this label, the way a browser's file dialog does: one `change` event, the input's `files` set. */
export const choose = (label: string, files: readonly File[] | null): void => {
  fireEvent.change(screen.getByLabelText(label), { target: { files } })
}

/** Replaces `FileReader` with one that fails, as a file that vanished from disk between the dialog and the read would. */
export const stubFailingFileReader = (): void => {
  vi.stubGlobal(
    'FileReader',
    class {
      error = new DOMException('gone')
      onload: (() => void) | null = null
      onerror: (() => void) | null = null

      readAsDataURL(): void {
        queueMicrotask(() => this.onerror?.())
      }
    }
  )
}

/**
 * Replaces `createImageBitmap`, which jsdom does not have, with one that answers an image of this size whatever the file holds.
 * `close` is the image's own, to assert that it was let go of.
 */
export const stubImage = (width: number, height: number) => {
  const image = { width, height, close: vi.fn() }
  const decode = vi.fn(() => Promise.resolve(image))
  vi.stubGlobal('createImageBitmap', decode)

  return { image, decode }
}

/**
 * Replaces `createImageBitmap` with one that answers when the test says so: `pending[n]` holds the two ways out of the `n`th call,
 * so that a test can finish the files chosen in any order. Every image is square.
 */
export const stubPendingImages = () => {
  const pending: { finish: () => void; fail: () => void }[] = []

  vi.stubGlobal(
    'createImageBitmap',
    () =>
      new Promise((resolve, reject) => {
        pending.push({
          finish: () => {
            resolve({ width: 8, height: 8, close: vi.fn() })
          },
          fail: () => {
            reject(new DOMException('not an image'))
          }
        })
      })
  )

  return pending
}

/**
 * Replaces the drawing and the encoding of a canvas, which jsdom does not have either. `encoded` is what `toBlob` answers (`null`:
 * the browser could not encode it); `context: null` is a browser that gives no drawing context. `canvases` collects the canvases
 * that were encoded.
 */
export const stubCanvas = ({ encoded, context }: { encoded: Blob | null; context?: null }) => {
  const drawImage = vi.fn()
  const canvases: HTMLCanvasElement[] = []

  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context === null ? null : ({ drawImage } as unknown as CanvasRenderingContext2D))
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    callback
  ) {
    canvases.push(this)
    queueMicrotask(() => {
      callback(encoded)
    })
  })

  return { drawImage, getContext, toBlob, canvases }
}

/** Counts the reads of a `FileReader` that have ended, to wait for a file whose result the form must drop. */
export const countFinishedReads = () => {
  const finished = vi.fn()
  const { readAsDataURL } = FileReader.prototype

  vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (this: FileReader, blob) {
    this.addEventListener('loadend', finished)
    readAsDataURL.call(this, blob)
  })

  return finished
}

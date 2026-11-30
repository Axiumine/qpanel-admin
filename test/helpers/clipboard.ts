import { onTestFinished, vi } from 'vitest'

/** jsdom has no `ClipboardItem`: this one only holds what it was made of. */
export class FakeClipboardItem {
  readonly data: Record<string, Promise<Blob>>

  constructor(data: Record<string, Promise<Blob>>) {
    this.data = data
  }
}

/** The text of a blob, which jsdom reads through a `FileReader`. */
export const textOfBlob = (blob: Blob): Promise<string> =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      resolve(reader.result as string)
    }
    reader.readAsText(blob)
  })

/**
 * A clipboard that keeps what is put on it in `written`, as a browser does: a `ClipboardItem` is written once its text has arrived, and
 * not at all when its text fails. `items: false` is a browser without `ClipboardItem`, which writes text only. It goes when the test
 * ends.
 */
export const stubClipboard = ({ items = true }: { items?: boolean } = {}) => {
  const written: string[] = []
  const writeText = vi.fn((text: string) => {
    written.push(text)
    return Promise.resolve()
  })
  const write = vi.fn(async ([item]: FakeClipboardItem[]) => {
    written.push(await textOfBlob(await item!.data['text/plain']!))
  })

  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText, write } })
  if (items) vi.stubGlobal('ClipboardItem', FakeClipboardItem)
  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
  })

  return { written, writeText, write }
}

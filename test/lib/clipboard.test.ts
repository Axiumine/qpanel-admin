import { describe, expect, it, vi } from 'vitest'

import { writeWhenReady } from '@/lib/clipboard'

import { stubClipboard, textOfBlob } from '../helpers/clipboard'

/** A text that arrives, or fails, when the test says so. */
const later = () => {
  let arrive: (text: string) => void = () => undefined
  let fail: () => void = () => undefined
  const text = new Promise<string>((resolve, reject) => {
    arrive = resolve
    fail = () => {
      reject(new Error('no text'))
    }
  })

  return { text, arrive: (value: string) => arrive(value), fail: () => fail() }
}

describe('writeWhenReady', () => {
  it('starts the write at once, before there is a text, and writes the text as plain text when it arrives', async () => {
    const clipboard = stubClipboard()
    const { text, arrive } = later()

    const done = writeWhenReady(text)

    expect(clipboard.write).toHaveBeenCalledTimes(1)
    expect(clipboard.written).toEqual([])
    const [item] = clipboard.write.mock.calls[0]![0]
    expect(Object.keys(item!.data)).toEqual(['text/plain'])

    arrive('the text')
    await done

    const blob = await item!.data['text/plain']!
    expect(blob.type).toBe('text/plain')
    await expect(textOfBlob(blob)).resolves.toBe('the text')
    expect(clipboard.written).toEqual(['the text'])
    expect(clipboard.writeText).not.toHaveBeenCalled()
  })

  it('writes nothing, and fails, when the text fails', async () => {
    const clipboard = stubClipboard()
    const { text, fail } = later()
    const done = writeWhenReady(text)

    fail()

    await expect(done).rejects.toThrow('no text')
    expect(clipboard.written).toEqual([])
  })

  // Vitest fails the run on a rejection nobody heard, which is what this would leave behind.
  it('fails when the write is refused before it looks at the text, and hears the text fail later', async () => {
    const clipboard = stubClipboard()
    clipboard.write.mockImplementation(() => Promise.reject(new Error('refused')))
    const { text, fail } = later()

    await expect(writeWhenReady(text)).rejects.toThrow('refused')

    fail()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

  describe('in a browser without ClipboardItem', () => {
    it('writes the text once it has arrived', async () => {
      const clipboard = stubClipboard({ items: false })
      const { text, arrive } = later()
      const done = writeWhenReady(text)
      expect(clipboard.writeText).not.toHaveBeenCalled()

      arrive('the text')
      await done

      expect(clipboard.writeText).toHaveBeenCalledExactlyOnceWith('the text')
      expect(clipboard.write).not.toHaveBeenCalled()
    })

    it('writes nothing, and fails, when the text fails', async () => {
      const clipboard = stubClipboard({ items: false })

      await expect(writeWhenReady(Promise.reject(new Error('no text')))).rejects.toThrow('no text')

      expect(clipboard.writeText).not.toHaveBeenCalled()
    })

    it('fails when the browser refuses the write', async () => {
      const clipboard = stubClipboard({ items: false })
      clipboard.writeText.mockImplementation(vi.fn(() => Promise.reject(new Error('refused'))))

      await expect(writeWhenReady(Promise.resolve('the text'))).rejects.toThrow('refused')
    })
  })
})

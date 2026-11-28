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

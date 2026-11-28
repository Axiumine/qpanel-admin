import type { IconInput } from '@gql/adminResource/graphql'

/** What the service accepts as an icon: the three formats a browser draws in an `<img>` that cannot carry script. SVG is not one of them. */
export const ICON_MIME_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp']

/** The most an icon may weigh, in bytes, as the service's `registrar_icon_size_limit` says (128 KB). */
export const ICON_MAX_BYTES = 131_072

export const ICON_WRONG_TYPE = 'The icon must be a PNG, JPEG or WebP image.'
export const ICON_TOO_LARGE = 'The icon must be 128 KB or smaller.'
export const ICON_UNREADABLE = 'The icon could not be read. Choose the file again.'

/** What this file needs of a chosen file, so that it can be checked without reading it. */
export interface IconFile {
  readonly type: string
  readonly size: number
}

/**
 * Why a chosen file cannot be an icon, or `null` when it can. Checked from the file's type and size, before a byte of it is read:
 * a 40 MB photograph is refused without being loaded into memory. The service checks again, and its check reads the bytes (the
 * browser's idea of a file's type is its extension, which anyone can rename).
 */
export const iconProblem = (file: IconFile): string | null => {
  if (!ICON_MIME_TYPES.includes(file.type)) return ICON_WRONG_TYPE
  if (file.size > ICON_MAX_BYTES) return ICON_TOO_LARGE

  return null
}

/** The data URL an `<img>` draws an icon from: the one shape the service answers with (`iconDataUrl`), so a new icon and a saved one look alike. */
export const iconDataUrl = (icon: IconInput): string => `data:${icon.mime};base64,${icon.base64}`

/**
 * The file as the service takes it: its type and its bytes in base64. `FileReader.readAsDataURL` answers `data:<type>;base64,<bytes>`
 * in the canonical encoding, with padding, which is what the service insists on; the part after the first comma is the bytes.
 */
export const readIcon = (file: File): Promise<IconInput> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      const url = reader.result as string

      resolve({ mime: file.type, base64: url.slice(url.indexOf(',') + 1) })
    }
    reader.onerror = () => {
      reject(reader.error)
    }

    reader.readAsDataURL(file)
  })

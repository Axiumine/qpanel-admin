import type { IconInput } from '@gql/adminResource/graphql'

import { squareIcon } from '@/registrars/squareIcon'

/**
 * What the service accepts as an icon: the four formats a browser draws in an `<img>`. ⚠️ An SVG can carry script, which an `<img>`
 * does not run: draw an icon through nothing else.
 */
export const ICON_MIME_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']

/** The most an icon may weigh, in bytes, as the service's `registrar_icon_size_limit` says (128 KB). */
export const ICON_MAX_BYTES = 131_072

export const ICON_WRONG_TYPE = 'The icon must be a PNG, JPEG, WebP or SVG image.'
export const ICON_TOO_LARGE = 'The icon must be 128 KB or smaller.'
export const ICON_UNREADABLE = 'The icon could not be read. Choose the file again.'

/** What this file needs of a chosen file, so that it can be checked without reading it. */
export interface IconFile {
  readonly type: string
  readonly size: number
}

/**
 * Why a file cannot be an icon, or `null` when it can. Checked from the file's type and size, before a byte of it is read:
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

/** How the base64 of each raster format begins: its signature, encoded. For WebP the `RIFF` container: the service reads further. */
const BASE64_SIGNATURES = [
  ['iVBORw0KGg', 'image/png'],
  ['/9j/', 'image/jpeg'],
  ['UklGR', 'image/webp']
] as const

/**
 * The file as the service takes it: its type and its bytes in base64. ⚠️ A raster image's type is the one its bytes say, not the
 * file's: that one comes from the name, and the service refuses a JPEG sent as a PNG. Other bytes keep the file's type. `FileReader.readAsDataURL` answers `data:<type>;base64,<bytes>`
 * in the canonical encoding, with padding, which is what the service insists on; the part after the first comma is the bytes.
 */
export const readIcon = (file: Blob): Promise<IconInput> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      const url = reader.result as string

      const base64 = url.slice(url.indexOf(',') + 1)
      const signature = BASE64_SIGNATURES.find(([start]) => base64.startsWith(start))

      resolve({ mime: signature?.[1] ?? file.type, base64 })
    }
    reader.onerror = () => {
      reject(reader.error)
    }

    reader.readAsDataURL(file)
  })

/** What became of a chosen file: the icon to send, or the sentence that says why there is none. */
export type PreparedIcon = { readonly icon: IconInput } | { readonly problem: string }

/**
 * A chosen file made into an icon: checked, cut to a square when it is not one, and read. The cut image is checked like the chosen
 * file, because the limits are on what is sent and an image encoded again can weigh more than it did. It never fails: what the
 * browser cannot decode, cut or read is a problem like any other.
 */
export const prepareIcon = async (file: File): Promise<PreparedIcon> => {
  const refused = iconProblem(file)

  if (refused !== null) return { problem: refused }

  try {
    const square = await squareIcon(file)
    const problem = iconProblem(square)

    return problem === null ? { icon: await readIcon(square) } : { problem }
  } catch {
    return { problem: ICON_UNREADABLE }
  }
}

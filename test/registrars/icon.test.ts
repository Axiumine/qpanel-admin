import { describe, expect, it } from 'vitest'

import {
  ICON_MAX_BYTES,
  ICON_MIME_TYPES,
  ICON_TOO_LARGE,
  ICON_UNREADABLE,
  ICON_WRONG_TYPE,
  iconDataUrl,
  iconProblem,
  readIcon
} from '@/registrars/icon'

import { fileOf, stubFailingFileReader } from '../helpers/files'

describe('the limits of an icon', () => {
  it('are the three formats the service reads, and 128 KB', () => {
    expect(ICON_MIME_TYPES).toEqual(['image/png', 'image/jpeg', 'image/webp'])
    expect(ICON_MAX_BYTES).toBe(131_072)
  })

  it('have a sentence each', () => {
    expect(ICON_WRONG_TYPE).toBe('The icon must be a PNG, JPEG or WebP image.')
    expect(ICON_TOO_LARGE).toBe('The icon must be 128 KB or smaller.')
    expect(ICON_UNREADABLE).toBe('The icon could not be read. Choose the file again.')
  })
})

describe('iconProblem', () => {
  it.each(['image/png', 'image/jpeg', 'image/webp'])('accepts %s', (type) => {
    expect(iconProblem({ type, size: 1 })).toBeNull()
  })

  it.each(['image/svg+xml', 'image/gif', 'image/avif', 'application/pdf', 'text/plain', '', 'IMAGE/PNG', 'image/png '])(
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

  it('keeps the type the browser gave the file', async () => {
    await expect(readIcon(fileOf('image/webp', 3))).resolves.toMatchObject({ mime: 'image/webp' })
  })

  it('fails with the reader error when the file cannot be read', async () => {
    stubFailingFileReader()

    await expect(readIcon(fileOf('image/png', 3))).rejects.toMatchObject({ name: 'Error', message: 'gone' })
  })
})

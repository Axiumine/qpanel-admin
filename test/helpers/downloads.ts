import { onTestFinished, vi } from 'vitest'

export interface DownloadedFile {
  readonly name: string
  readonly address: string
  readonly blob: Blob
}

/**
 * What a test sees of a download: jsdom has neither object addresses nor downloads, so the addresses are made here and a press on a
 * link with `download` is recorded instead of followed.
 */
export const stubDownloads = () => {
  const blobs = new Map<string, Blob>()
  const files: DownloadedFile[] = []
  const revoked: string[] = []
  const create = URL.createObjectURL
  const revoke = URL.revokeObjectURL

  URL.createObjectURL = (blob: Blob | MediaSource) => {
    const address = `blob:test/${String(blobs.size + 1)}`
    blobs.set(address, blob as Blob)
    return address
  }
  URL.revokeObjectURL = (address: string) => {
    revoked.push(address)
  }
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    const address = this.getAttribute('href') as string
    files.push({ name: this.download, address, blob: blobs.get(address) as Blob })
  })
  onTestFinished(() => {
    URL.createObjectURL = create
    URL.revokeObjectURL = revoke
  })

  return { files, revoked }
}

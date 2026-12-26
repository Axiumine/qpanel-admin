import type { PointerEvent } from 'react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useClient } from 'urql'

import { PageNoteDocument } from '@/api/operations/adminResource/pageNote'
import { SavePageNoteDocument } from '@/api/operations/adminResource/savePageNote'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconSave, IconX } from '@/components/ui/icons'
import { useErrorToast } from '@/lib/useErrorToast'
import { CTX_PAGE_NOTE } from '@/notes/context'
import { followPointer } from '@/notes/followPointer'
import type { Frame } from '@/notes/frame'
import { moved, resized } from '@/notes/frame'
import { PAGE_NOTE_MAX, PAGE_NOTE_READ_UNAVAILABLE, pageNoteSaveFailure } from '@/notes/messages'

interface NotePopupProps {
  /** The path of the page whose note this is. */
  page: string
  frame: Frame
  onFrame: (frame: Frame) => void
  /** Says whether the text differs from the saved one, at every change of it. */
  onDirty: (dirty: boolean) => void
  onClose: () => void
}

/** The note as read for a page, and as it is being written. */
interface Draft {
  readonly page: string
  readonly saved: string
  readonly draft: string
}

/**
 * The note of a page, in a box that floats over it: dragged by its head, resized by its corner. It is not a modal: the page
 * under it stays usable. The disk saves and closes, the cross closes and keeps the note as it was. A note saved blank is
 * deleted.
 */
export const NotePopup = ({ page, frame, onFrame, onDirty, onClose }: NotePopupProps) => {
  const client = useClient()
  const [text, setText] = useState<Draft | null>(null)
  /** The page whose note could not be read. */
  const [unread, setUnread] = useState<string | null>(null)
  const report = useErrorToast()
  const [saving, setSaving] = useState(false)
  // Nothing until this page's note is read: what another page's was must not be saved under this one.
  const current = text?.page === page ? text : null

  useEffect(() => {
    let left = false

    void client
      .query(PageNoteDocument, { page }, { ...CTX_PAGE_NOTE, requestPolicy: 'network-only' })
      .toPromise()
      .then((result) => {
        if (left) return

        // A refused read is not an empty note: saving over it would delete the one there is.
        if (result.error !== undefined) {
          setUnread(page)
          return
        }

        const saved = result.data?.pageNote?.body ?? ''
        setUnread(null)
        setText({ page, saved, draft: saved })
      })

    return () => {
      left = true
    }
  }, [client, page])

  const write = (draft: string, read: Draft) => {
    setText({ ...read, draft })
    onDirty(draft !== read.saved)
  }

  const save = async (read: Draft) => {
    setSaving(true)
    report(null)
    const result = await client.mutation(SavePageNoteDocument, { page, body: read.draft }, CTX_PAGE_NOTE).toPromise()

    if (result.error !== undefined) {
      report(pageNoteSaveFailure(result.error))
      setSaving(false)
      return
    }

    onClose()
  }

  const drag = (down: PointerEvent<HTMLElement>) => {
    // The buttons of the head are pressed, not dragged.
    if ((down.target as Element).closest('button') !== null) return

    followPointer(down, (dx, dy) => onFrame(moved(frame, frame.left + dx, frame.top + dy)))
  }

  const resize = (down: PointerEvent<HTMLElement>) => {
    down.preventDefault()
    followPointer(down, (dx, dy) => onFrame(resized(frame, frame.width + dx, frame.height + dy)))
  }

  return createPortal(
    <div
      role="dialog"
      aria-label="Page note"
      style={{ ...frame }}
      className="fixed z-40 flex flex-col overflow-hidden rounded-box border border-line bg-surface shadow-lg"
    >
      <div onPointerDown={drag} className="flex cursor-move touch-none items-center gap-1 border-b border-line pl-3 select-none">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
          Note <span className="font-normal text-ink-muted">{page}</span>
        </h2>
        <IconButton
          label="Save note"
          variant="bare"
          disabled={current === null || saving}
          onClick={() => void save(current as Draft)}
        >
          <IconSave />
        </IconButton>
        <IconButton label="Close without saving" variant="bare" disabled={saving} onClick={onClose}>
          <IconX />
        </IconButton>
      </div>
      {unread === page ? <ContentError message={PAGE_NOTE_READ_UNAVAILABLE} /> : null}
      <textarea
        aria-label="Note text"
        autoFocus
        readOnly={current === null || saving}
        maxLength={PAGE_NOTE_MAX}
        value={current?.draft ?? ''}
        onChange={(event) => write(event.target.value, current as Draft)}
        className="squared-paper min-h-0 flex-1 resize-none text-sm outline-none"
      />
      <div
        title="Drag to resize"
        onPointerDown={resize}
        className="absolute right-0 bottom-0 size-4 cursor-nwse-resize touch-none bg-[linear-gradient(135deg,transparent_50%,var(--color-ink-muted)_50%)]"
      />
    </div>,
    document.body
  )
}

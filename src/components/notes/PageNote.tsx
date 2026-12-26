import { useState } from 'react'
import { useQuery } from 'urql'

import { PageNoteDocument } from '@/api/operations/adminResource/pageNote'
import { NotePopup } from '@/components/notes/NotePopup'
import { Button } from '@/components/ui/Button'
import { CTX_PAGE_NOTE } from '@/notes/context'
import type { Frame } from '@/notes/frame'
import { openingFrame } from '@/notes/frame'

/**
 * The "Note" button of every signed-in page, with a dot after the word when the page has a note, and the popup it opens.
 *
 * An open popup follows the admin from page to page, showing each page's note, until something is typed in it: it then stays
 * with the page it was written on until it is saved or closed, so that walking away loses no text. Its place and size are kept
 * here, for the next opening, and nowhere else: the app uses no web storage.
 */
export const PageNote = ({ page }: { page: string }) => {
  const [open, setOpen] = useState(false)
  const [frame, setFrame] = useState<Frame | null>(null)
  const [writtenOn, setWrittenOn] = useState<string | null>(null)
  const shown = writtenOn ?? page
  const [{ data }] = useQuery({ query: PageNoteDocument, variables: { page }, context: CTX_PAGE_NOTE })
  // urql holds the last page's answer while this one's is read.
  const noted = data?.pageNote?.page === page

  const show = () => {
    if (open) return

    setFrame(openingFrame(frame))
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    setWrittenOn(null)
  }

  return (
    <>
      <Button variant="ghost" aria-label={noted ? 'Page note, this page has one' : 'Page note'} onClick={show}>
        Note
        {noted ? <span aria-hidden="true" data-testid="note-dot" className="size-2 rounded-full bg-brand" /> : null}
      </Button>
      {open ? (
        <NotePopup
          page={shown}
          frame={frame as Frame}
          onFrame={setFrame}
          onDirty={(dirty) => setWrittenOn(dirty ? shown : null)}
          onClose={close}
        />
      ) : null}
    </>
  )
}

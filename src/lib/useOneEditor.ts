import { useState } from 'react'

import { useErrorToast } from '@/lib/useErrorToast'

/**
 * The state of a section that edits in place: one form open at a time (`editor` says which), and `report`, which says in a toast why
 * a delete or another action of the section was refused. Opening a form drops the one that was open and that toast; `done` closes it
 * and tells the page to read again (`onChanged`).
 */
export const useOneEditor = <Editor>(onChanged: () => void) => {
  // Each opening is an object of its own, so that `done` can tell the one it saved from a later one of the same form.
  const [opened, setOpened] = useState<{ readonly editor: Editor } | null>(null)
  const report = useErrorToast()

  // Asked again for the form that is open, it stays the same one: a save that is in flight still closes it.
  const open = (next: Editor) => {
    report(null)
    setOpened((current) =>
      current !== null && JSON.stringify(current.editor) === JSON.stringify(next) ? current : { editor: next }
    )
  }

  const close = () => {
    setOpened(null)
  }

  // Only the form that saved is closed: the service answers later, and another form may have been opened meanwhile.
  const done = () => {
    setOpened((current) => (current === opened ? null : current))
    onChanged()
  }

  return { editor: opened?.editor ?? null, report, open, close, done }
}

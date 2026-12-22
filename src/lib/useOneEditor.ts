import { useState } from 'react'

/** A refusal of a delete, said under the item it was about. */
export interface Problem {
  readonly id: string
  readonly message: string
}

/**
 * The state of a section that edits in place: one form open at a time (`editor` says which), and the refusal of the last delete.
 * Opening a form drops the one that was open and the refusal; `done` closes it and tells the page to read again (`onChanged`).
 */
export const useOneEditor = <Editor>(onChanged: () => void) => {
  // Each opening is an object of its own, so that `done` can tell the one it saved from a later one of the same form.
  const [opened, setOpened] = useState<{ readonly editor: Editor } | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)

  // Asked again for the form that is open, it stays the same one: a save that is in flight still closes it.
  const open = (next: Editor) => {
    setProblem(null)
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

  return { editor: opened?.editor ?? null, problem, setProblem, open, close, done }
}

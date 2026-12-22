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
  const [editor, setEditor] = useState<Editor | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)

  // Asked again for the form that is open, it stays the same one: a save that is in flight still closes it.
  const open = (next: Editor) => {
    setProblem(null)
    setEditor((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
  }

  const close = () => {
    setEditor(null)
  }

  // Only the form that saved is closed: the service answers later, and another form may have been opened meanwhile.
  const done = () => {
    setEditor((current) => (current === editor ? null : current))
    onChanged()
  }

  return { editor, problem, setProblem, open, close, done }
}

/** A note as it is shown, wherever it is: in italic, with its lines as they were written. */
export const NoteText = ({ children }: { children: string }) => (
  <span className="block break-words whitespace-pre-wrap italic">{children}</span>
)

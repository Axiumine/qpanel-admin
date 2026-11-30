import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { AddClientNoteDocument } from '@/api/operations/adminResource/addClientNote'
import { DeleteClientNoteDocument } from '@/api/operations/adminResource/deleteClientNote'
import { UpdateClientNoteDocument } from '@/api/operations/adminResource/updateClientNote'
import { noteDeleteFailure, noteSaveFailure } from '@/clients/messages'
import type { NoteFormInput, NoteFormValues } from '@/clients/schemas'
import { noteSchema } from '@/clients/schemas'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconSave, IconTrash, IconX } from '@/components/ui/icons'
import { NoteText } from '@/components/ui/NoteText'
import { TextareaField } from '@/components/ui/TextareaField'
import { dayOf } from '@/lib/format'

export interface ClientNote {
  readonly id: string
  readonly body: string
  readonly createdAt: string
}

interface ClientNotesProps {
  clientId: string
  /** The client's notes, newest first, as the service answers them. */
  notes: readonly ClientNote[]
  /** Called after a note was added, rewritten or deleted: the page asks the service for the client again. */
  onChanged: () => void
}

/** The form that adds a note. The body is emptied once the note is saved, and kept when the service refuses it. */
const AddNoteForm = ({ clientId, onChanged }: Pick<ClientNotesProps, 'clientId' | 'onChanged'>) => {
  const client = useClient()
  const [failure, setFailure] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<NoteFormInput, unknown, NoteFormValues>({ resolver: zodResolver(noteSchema) })

  const submit = handleSubmit(async ({ body }) => {
    const result = await client.mutation(AddClientNoteDocument, { idClient: clientId, body }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.addClientNote === undefined) {
      setFailure(noteSaveFailure(result.error))
      return
    }

    setFailure(null)
    // ⚠️ With values, never a bare `reset()`: see the note on `EMPTY_PASSWORDS` in `SettingsPage.tsx`.
    reset({ body: '' })
    onChanged()
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <TextareaField label="New note" error={errors.body?.message} {...register('body')} />
      <div>
        <IconButton type="submit" variant="primary" label="Add note" disabled={isSubmitting}>
          <IconPlus />
        </IconButton>
      </div>
    </form>
  )
}

/**
 * One note: its text, the day it was written, and what can be done to it. "Edit" turns the text into a form in place; "Delete" asks
 * first. A refusal is said under the note it was about.
 */
const NoteItem = ({ note, onChanged }: { note: ClientNote; onChanged: () => void }) => {
  const client = useClient()
  const [editing, setEditing] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  // A note has no name: the day it was written, which it shows, is what its buttons are named with.
  const day = dayOf(note.createdAt)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<NoteFormInput, unknown, NoteFormValues>({ resolver: zodResolver(noteSchema) })

  const save = handleSubmit(async ({ body }) => {
    const result = await client.mutation(UpdateClientNoteDocument, { id: note.id, body }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateClientNote === undefined) {
      setFailure(noteSaveFailure(result.error))
      return
    }

    setFailure(null)
    setEditing(false)
    onChanged()
  })

  // ⚠️ The form is filled here, with the text as it is now, and not by `defaultValues`: those are read once, at mount, and
  // the page may have read a newer body since (a change made in another tab), which saving the old one would undo. This
  // also drops what a cancelled edit left behind.
  const edit = () => {
    reset({ body: note.body })
    setEditing(true)
  }

  const cancel = () => {
    setFailure(null)
    setEditing(false)
  }

  const remove = async () => {
    const result = await client.mutation(DeleteClientNoteDocument, { id: note.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteClientNote !== true) {
      setFailure(noteDeleteFailure(result.error))
      return
    }

    onChanged()
  }

  return (
    <li className="flex flex-col gap-2 rounded-box border border-line bg-surface p-4">
      {failure === null ? null : <FormError message={failure} />}
      {editing ? (
        <form onSubmit={save} noValidate className="flex flex-col gap-3">
          <TextareaField label="Note" error={errors.body?.message} {...register('body')} />
          <div className="flex gap-2">
            <IconButton type="submit" variant="primary" label="Save note" disabled={isSubmitting}>
              <IconSave />
            </IconButton>
            <IconButton label="Cancel editing note" onClick={cancel}>
              <IconX />
            </IconButton>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm">
            <NoteText>{note.body}</NoteText>
          </p>
          <p className="text-xs text-ink-muted">{day}</p>
          <div className="flex gap-2">
            <IconButton label={`Edit note of ${day}`} tooltip="Edit note" onClick={edit}>
              <IconPen />
            </IconButton>
            <ConfirmDialog
              trigger={
                <IconButton variant="danger" label={`Delete note of ${day}`} tooltip="Delete note">
                  <IconTrash />
                </IconButton>
              }
              title="Delete this note?"
              description="The note will be deleted. This cannot be undone."
              confirmText="Delete"
              confirmLabel="Delete note"
              confirmIcon={<IconTrash />}
              cancelLabel="Cancel deletion"
              onConfirm={() => void remove()}
            />
          </div>
        </>
      )}
    </li>
  )
}

/** A client's notes, newest first as the service answers them, with the form that adds one above them. */
export const ClientNotes = ({ clientId, notes, onChanged }: ClientNotesProps) => (
  <section aria-label="Notes" className="flex flex-col gap-4">
    <h2 className="text-lg font-semibold">Notes</h2>
    <AddNoteForm clientId={clientId} onChanged={onChanged} />
    {notes.length === 0 ? (
      <p className="text-sm text-ink-muted">No notes yet.</p>
    ) : (
      <ul aria-label="Client notes" className="flex flex-col gap-3">
        {notes.map((note) => (
          <NoteItem key={note.id} note={note} onChanged={onChanged} />
        ))}
      </ul>
    )}
  </section>
)

import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateSshUserDocument } from '@/api/operations/adminResource/createSshUser'
import { DeleteSshUserDocument } from '@/api/operations/adminResource/deleteSshUser'
import { UpdateSshUserDocument } from '@/api/operations/adminResource/updateSshUser'
import { SshUserCard } from '@/components/ssh/SshUserCard'
import type { SshUserSaveValues } from '@/components/ssh/SshUserForm'
import { SshUserForm } from '@/components/ssh/SshUserForm'
import { IconButton } from '@/components/ui/IconButton'
import { IconUserPlus } from '@/components/ui/icons'
import { useToasts } from '@/lib/toasts'
import { EMPTY_SSH_USER } from '@/ssh/form'
import { DEFAULT_LOGINS } from '@/ssh/logins'
import { sshUserCreateFailure, sshUserDeleteFailure, sshUserUpdateFailure } from '@/ssh/messages'
import type { SshServer, SshUser } from '@/ssh/outputs'

/** The one form that is open: a new user's, or that of the user being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

/** A refusal of a delete, said on the card of the user it was about. */
interface Refusal {
  readonly id: string
  readonly message: string
}

interface SshUsersProps {
  server: SshServer
  /** Called after anything was added, rewritten or deleted: the page asks the service for the server again. */
  onChanged: () => void
}

/**
 * The users who log in to a server over SSH, one card each, added, edited and deleted in place, one form at a time. Every change is
 * followed by a new read of the server.
 */
export const SshUsers = ({ server, onChanged }: SshUsersProps) => {
  const client = useClient()
  const toasts = useToasts()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [refusal, setRefusal] = useState<Refusal | null>(null)

  const open = (next: Editor) => {
    setRefusal(null)
    setEditor(next)
  }

  const close = () => {
    setEditor(null)
  }

  const done = () => {
    setEditor(null)
    onChanged()
  }

  const create = async (values: SshUserSaveValues): Promise<string | null> => {
    const input = { idServer: server.id, ...values }
    const result = await client.mutation(CreateSshUserDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createSshUser === undefined) return sshUserCreateFailure(result.error)

    done()
    return null
  }

  const update = async (id: string, input: SshUserSaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateSshUserDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateSshUser === undefined) return sshUserUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (user: SshUser) => {
    const result = await client.mutation(DeleteSshUserDocument, { id: user.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSshUser !== true) {
      setRefusal({ id: user.id, message: sshUserDeleteFailure(result.error) })
      return
    }

    setRefusal(null)
    toasts.show({ message: `Deleted the user ${user.username}.` })
    onChanged()
  }

  return (
    <section aria-label="SSH users" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">SSH users</h2>
        <IconButton
          variant="primary"
          label="Add SSH user"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconUserPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div role="group" aria-label="New SSH user" className="rounded-box border border-line bg-surface p-4">
          <SshUserForm
            initial={EMPTY_SSH_USER}
            initialLogins={DEFAULT_LOGINS}
            hasPassword={false}
            hasOtp={false}
            submitLabel="Save new SSH user"
            onSave={create}
            onCancel={close}
          />
        </div>
      ) : null}

      {server.sshUsers.length === 0 ? <p className="text-sm text-ink-muted">No SSH users yet.</p> : null}
      {server.sshUsers.map((user) => (
        <SshUserCard
          key={user.id}
          server={server}
          user={user}
          editing={editor?.kind === 'edit' && editor.id === user.id}
          refusal={refusal?.id === user.id ? refusal.message : null}
          onEdit={() => {
            open({ kind: 'edit', id: user.id })
          }}
          onSave={(values) => update(user.id, values)}
          onCancel={close}
          onDelete={() => void remove(user)}
          onChanged={onChanged}
        />
      ))}
    </section>
  )
}

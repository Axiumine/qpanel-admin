import { useState } from 'react'

import { StoredPassword } from '@/components/instances/StoredPassword'
import type { Knocking } from '@/components/ssh/KnockButtons'
import { SshCommands } from '@/components/ssh/SshCommands'
import { SshKeys } from '@/components/ssh/SshKeys'
import type { SshUserSaveValues } from '@/components/ssh/SshUserForm'
import { SshUserForm } from '@/components/ssh/SshUserForm'
import { StoredSecret } from '@/components/ssh/StoredSecret'
import { UserIdentities } from '@/components/ssh/UserIdentities'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { IconButton } from '@/components/ui/IconButton'
import { IconChevronUp, IconPen, IconPlug } from '@/components/ui/icons'
import { NoteText } from '@/components/ui/NoteText'
import { sshUserToFormInput, sshUserToWays } from '@/ssh/form'
import { describeLogin } from '@/ssh/logins'
import type { SshServer, SshUser } from '@/ssh/outputs'

interface SshUserCardProps {
  knocking: Knocking
  server: SshServer
  user: SshUser
  editing: boolean
  onEdit: () => void
  onSave: (values: SshUserSaveValues) => Promise<string | null>
  onCancel: () => void
  /** Called once the admin has confirmed the delete. */
  onDelete: () => void
  onChanged: () => void
}

/**
 * One SSH user of a server: their account's password, shell and notes, the ways they log in, each with its stored secrets and note, their keys, the shared identities linked to them,
 * and the commands that log them in, which open and close with their button. Editing gives the card to the form, which drops a revealed value with it.
 */
export const SshUserCard = ({
  server,
  user,
  editing,
  onEdit,
  onSave,
  onCancel,
  onDelete,
  onChanged,
  knocking
}: SshUserCardProps) => {
  const [commands, setCommands] = useState(false)

  return (
    <article
      aria-label={`SSH user ${user.username}`}
      className="flex flex-col gap-4 rounded-box border border-line bg-surface p-4"
    >
      {editing ? (
        <SshUserForm
          initial={sshUserToFormInput(user)}
          hasPassword={Boolean(user.passwordSecretId)}
          initialWays={sshUserToWays(user)}
          submitLabel="Save SSH user"
          onSave={onSave}
          onCancel={onCancel}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-mono text-base font-semibold break-all">{user.username}</h3>
            <div className="flex gap-2">
              <IconButton
                aria-expanded={commands}
                label={`${commands ? 'Hide' : 'Show'} commands of ${user.username}`}
                tooltip={commands ? 'Hide commands' : 'Show commands'}
                onClick={() => {
                  setCommands((open) => !open)
                }}
              >
                {commands ? <IconChevronUp /> : <IconPlug />}
              </IconButton>
              <IconButton label={`Edit SSH user ${user.username}`} tooltip="Edit user" onClick={onEdit}>
                <IconPen />
              </IconButton>
              <DeleteButton
                action="Delete SSH user"
                label={`Delete SSH user ${user.username}`}
                tooltip="Delete user"
                title="Delete this SSH user?"
                description={`${user.username}, their keys and their stored secrets will be deleted. This cannot be undone.`}
                onConfirm={onDelete}
              />
            </div>
          </div>
          {commands ? (
            <section aria-label={`Commands of ${user.username}`} className="rounded-box border border-line bg-canvas p-3">
              <SshCommands
                knocking={knocking}
                idServer={server.id}
                serverName={server.name}
                endpoint={server.sshEndpoint ?? null}
                addresses={server.sshAddresses}
                user={user}
              />
            </section>
          ) : null}
          {user.passwordSecretId ? (
            <div>
              <p className="text-xs text-ink-muted">Password</p>
              <StoredPassword secretId={user.passwordSecretId} owner={user.username} />
            </div>
          ) : null}
          {user.shell ? (
            <div>
              <p className="text-xs text-ink-muted">Shell</p>
              <p className="font-mono text-sm break-all">{user.shell}</p>
            </div>
          ) : null}
          {user.notes ? (
            <p className="text-sm">
              <NoteText>{user.notes}</NoteText>
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <p className="text-xs text-ink-muted">Ways to log in (any one)</p>
            <ul aria-label={`Ways ${user.username} logs in`} className="flex flex-col gap-2">
              {user.logins.map((way, index) => {
                const owner = `${user.username} (way ${String(index + 1)})`

                return (
                  <li key={way.id} className="flex flex-col gap-2 rounded-box border border-line p-3">
                    <p className="text-sm font-semibold">{describeLogin(way.methods)}</p>
                    {/* A way that asks a password says when none is stored; one that does not has the line only to show one. */}
                    {way.passwordSecretId || way.methods.includes('PASSWORD') ? (
                      <div>
                        <p className="text-xs text-ink-muted">Password</p>
                        <StoredPassword secretId={way.passwordSecretId ?? null} owner={owner} />
                      </div>
                    ) : null}
                    {way.otpSecretId ? (
                      <StoredSecret secretId={way.otpSecretId} noun="one-time code secret" owner={owner} />
                    ) : null}
                    {way.notes ? (
                      <p className="text-sm">
                        <NoteText>{way.notes}</NoteText>
                      </p>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}
      <SshKeys user={user} onChanged={onChanged} />
      <UserIdentities user={user} onChanged={onChanged} />
    </article>
  )
}

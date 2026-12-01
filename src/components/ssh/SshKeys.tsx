import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateSshKeyDocument } from '@/api/operations/adminResource/createSshKey'
import { DeleteSshKeyDocument } from '@/api/operations/adminResource/deleteSshKey'
import { UpdateSshKeyDocument } from '@/api/operations/adminResource/updateSshKey'
import { CopyBox } from '@/components/ssh/CopyBox'
import type { SshKeySaveValues } from '@/components/ssh/SshKeyForm'
import { SshKeyForm } from '@/components/ssh/SshKeyForm'
import { StoredSecret } from '@/components/ssh/StoredSecret'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { useToasts } from '@/lib/toasts'
import { EMPTY_SSH_KEY, sshKeyToFormInput } from '@/ssh/form'
import { sshKeyCreateFailure, sshKeyDeleteFailure, sshKeyUpdateFailure } from '@/ssh/messages'
import type { SshKey, SshUser } from '@/ssh/outputs'
import { KEY_KIND_LABEL } from '@/ssh/schemas'

/** The one form that is open: a new key's, or that of the key being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

/** The stored secrets of a key, each with what it is called. */
const secretsOf = (key: SshKey): readonly { readonly noun: string; readonly id: string }[] =>
  [
    { noun: 'private key', id: key.privateKeySecretId },
    { noun: 'passphrase', id: key.passphraseSecretId },
    { noun: 'PIN', id: key.pinSecretId }
  ].flatMap(({ noun, id }) => (id ? [{ noun, id }] : []))

const KeyDetails = ({ sshKey, owner }: { sshKey: SshKey; owner: string }) => (
  <>
    {sshKey.location ? (
      <p className="text-sm">
        <span className="mr-2 text-ink-muted">File</span>
        <span className="font-mono break-all">{sshKey.location}</span>
      </p>
    ) : null}
    {sshKey.publicKey ? <CopyBox label="Public key" copyName={`public key of ${owner}`} text={sshKey.publicKey} /> : null}
    {sshKey.certificate ? <CopyBox label="Certificate" copyName={`certificate of ${owner}`} text={sshKey.certificate} /> : null}
    {secretsOf(sshKey).map(({ noun, id }) => (
      <StoredSecret key={noun} secretId={id} noun={noun} owner={owner} />
    ))}
  </>
)

interface SshKeysProps {
  user: SshUser
  /** Called after a key was added, rewritten or deleted: the page asks the service for the server again. */
  onChanged: () => void
}

/** The keys of an SSH user, added, edited and deleted in place, one form at a time. */
export const SshKeys = ({ user, onChanged }: SshKeysProps) => {
  const client = useClient()
  const toasts = useToasts()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)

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

  const create = async (input: SshKeySaveValues): Promise<string | null> => {
    const result = await client.mutation(CreateSshKeyDocument, { idSshUser: user.id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createSshKey === undefined) return sshKeyCreateFailure(result.error)

    done()
    return null
  }

  // A key keeps its kind: an update does not send it.
  const update = async (id: string, { kind: _kind, ...input }: SshKeySaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateSshKeyDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateSshKey === undefined) return sshKeyUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (key: SshKey) => {
    const result = await client.mutation(DeleteSshKeyDocument, { id: key.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSshKey !== true) {
      setRefusal(sshKeyDeleteFailure(result.error))
      return
    }

    setRefusal(null)
    toasts.show({ message: `Deleted the key ${key.label}.` })
    onChanged()
  }

  return (
    <section aria-label={`Keys of ${user.username}`} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h4 className="text-sm font-semibold">Keys</h4>
        <IconButton
          label={`Add key to ${user.username}`}
          tooltip="Add key"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div role="group" aria-label="New key" className="rounded-box border border-line bg-canvas p-3">
          <SshKeyForm initial={EMPTY_SSH_KEY} saved={null} submitLabel="Save new key" onSave={create} onCancel={close} />
        </div>
      ) : null}
      {refusal === null ? null : <FormError message={refusal} />}
      {user.keys.length === 0 ? <p className="text-sm text-ink-muted">No keys.</p> : null}
      {user.keys.map((key) => {
        const owner = `${key.label} of ${user.username}`

        return (
          <div
            key={key.id}
            role="group"
            aria-label={`Key ${key.label}`}
            className="flex flex-col gap-2 rounded-box border border-line p-3"
          >
            {editor?.kind === 'edit' && editor.id === key.id ? (
              <SshKeyForm
                initial={sshKeyToFormInput(key)}
                saved={{
                  hasPrivateKey: Boolean(key.privateKeySecretId),
                  hasPassphrase: Boolean(key.passphraseSecretId),
                  hasPin: Boolean(key.pinSecretId)
                }}
                submitLabel="Save key"
                onSave={(values) => update(key.id, values)}
                onCancel={close}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold break-words">
                    {key.label}
                    <Badge tone="neutral">{KEY_KIND_LABEL[key.kind]}</Badge>
                  </p>
                  <div className="flex gap-2">
                    <IconButton
                      label={`Edit key ${owner}`}
                      tooltip="Edit key"
                      onClick={() => {
                        open({ kind: 'edit', id: key.id })
                      }}
                    >
                      <IconPen />
                    </IconButton>
                    <ConfirmDialog
                      trigger={
                        <IconButton variant="danger" label={`Delete key ${owner}`} tooltip="Delete key">
                          <IconTrash />
                        </IconButton>
                      }
                      title="Delete this key?"
                      description={`${key.label} and its stored secrets will be deleted. This cannot be undone.`}
                      confirmText="Delete"
                      confirmLabel="Delete key"
                      confirmIcon={<IconTrash />}
                      cancelLabel="Cancel deletion"
                      onConfirm={() => void remove(key)}
                    />
                  </div>
                </div>
                <KeyDetails sshKey={key} owner={owner} />
              </>
            )}
          </div>
        )
      })}
    </section>
  )
}

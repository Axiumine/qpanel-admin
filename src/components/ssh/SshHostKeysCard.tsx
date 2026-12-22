import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { AddSshHostKeyDocument } from '@/api/operations/adminResource/addSshHostKey'
import { DeleteSshHostKeyDocument } from '@/api/operations/adminResource/deleteSshHostKey'
import { CopyBox } from '@/components/ssh/CopyBox'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash, IconX } from '@/components/ui/icons'
import { TextareaField } from '@/components/ui/TextareaField'
import { useToasts } from '@/lib/toasts'
import { useSaveFailure } from '@/lib/useSaveFailure'
import { hostKeyAddFailure, hostKeyDeleteFailure, SSH_KNOWN_HOSTS_UNAVAILABLE } from '@/ssh/messages'
import { knownHosts, type SshAddress, type SshHostKey } from '@/ssh/outputs'
import { type HostKeyFormInput, type HostKeyFormValues, hostKeySchema } from '@/ssh/schemas'

interface FormProps {
  /** Adds the line and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: HostKeyFormValues) => Promise<string | null>
}

const HostKeyForm = ({ onSave }: FormProps) => {
  const [failure, setFailure] = useSaveFailure()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<HostKeyFormInput, unknown, HostKeyFormValues>({ resolver: zodResolver(hostKeySchema) })

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <div className="flex max-w-2xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        <p className="text-xs text-ink-muted">The public key the server answers with, from /etc/ssh/ssh_host_ed25519_key.pub.</p>
        <TextareaField label="Host key line" spellCheck={false} error={errors.publicKey?.message} {...register('publicKey')} />
      </div>
      <SaveButton label="Save new host key" disabled={isSubmitting} />
    </form>
  )
}

interface SshHostKeysCardProps {
  idServer: string
  keys: readonly SshHostKey[]
  /** Where the server answers, the address of its SSH endpoint first: what the `known_hosts` lines name. Empty with no endpoint. */
  hosts: readonly Pick<SshAddress, 'host' | 'port'>[]
  /** Called after a key was added or deleted: the page asks the service for the server again. */
  onChanged: () => void
}

/**
 * The host keys recorded for a server: what its SSH daemon answers with, each with its fingerprint, added by pasting its line. With an
 * address to name, the lines of `known_hosts` that trust them are there to copy.
 */
export const SshHostKeysCard = ({ idServer, keys, hosts, onChanged }: SshHostKeysCardProps) => {
  const client = useClient()
  const toasts = useToasts()
  const [adding, setAdding] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const lines = knownHosts(hosts, keys)

  const add = async ({ publicKey }: HostKeyFormValues): Promise<string | null> => {
    const result = await client.mutation(AddSshHostKeyDocument, { idServer, publicKey }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.addSshHostKey === undefined) return hostKeyAddFailure(result.error)

    setAdding(false)
    onChanged()
    return null
  }

  const remove = async (id: string) => {
    const result = await client.mutation(DeleteSshHostKeyDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSshHostKey !== true) {
      setRefusal(hostKeyDeleteFailure(result.error))
      // A key that is gone already must leave the list, and the known_hosts lines with it. No other refusal reads again: a read
      // that fails, with the service out of reach, would take the page off the screen.
      if (codeOf(result.error) === ERROR_CODE.notFound) onChanged()
      return
    }

    setRefusal(null)
    toasts.show({ message: 'Deleted the host key.' })
    onChanged()
  }

  return (
    <section aria-label="Host keys" className="flex flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Host keys</h2>
        <IconButton
          label={adding ? 'Cancel host key form' : 'Add host key'}
          tooltip={adding ? 'Cancel' : 'Add host key'}
          onClick={() => {
            setRefusal(null)
            setAdding((open) => !open)
          }}
        >
          {adding ? <IconX /> : <IconPlus />}
        </IconButton>
      </div>
      {adding ? <HostKeyForm onSave={add} /> : null}
      {refusal === null ? null : <FormError message={refusal} />}
      {keys.length === 0 ? <p className="text-sm text-ink-muted">No host key yet.</p> : null}
      {keys.map((key) => (
        <div
          key={key.id}
          role="group"
          aria-label={`Host key ${key.fingerprint}`}
          className="flex flex-col gap-2 rounded-box border border-line p-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
              <Badge tone="neutral">{key.keyType}</Badge>
              <span translate="no" className="font-mono break-all">
                {key.fingerprint}
              </span>
            </p>
            <ConfirmDialog
              trigger={
                <IconButton variant="danger" label={`Delete host key ${key.fingerprint}`} tooltip="Delete host key">
                  <IconTrash />
                </IconButton>
              }
              title="Delete this host key?"
              description={`The key with fingerprint ${key.fingerprint} will no longer be recorded. This cannot be undone.`}
              confirmText="Delete"
              confirmLabel="Delete host key"
              confirmIcon={<IconTrash />}
              cancelLabel="Cancel deletion"
              onConfirm={() => void remove(key.id)}
            />
          </div>
          <CopyBox label="Public key" copyName={`public key ${key.fingerprint}`} text={key.publicKey} />
        </div>
      ))}
      {lines === null ? <FormError message={SSH_KNOWN_HOSTS_UNAVAILABLE} /> : null}
      {lines === null || lines.length === 0 ? null : (
        <CopyBox label="known_hosts lines" copyName="known_hosts lines" text={lines.join('\n')} />
      )}
    </section>
  )
}

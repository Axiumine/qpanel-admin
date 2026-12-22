import type { ServiceCredentialKind } from '@gql/adminResource/graphql'
import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateServiceCredentialDocument } from '@/api/operations/adminResource/createServiceCredential'
import { DeleteServiceCredentialDocument } from '@/api/operations/adminResource/deleteServiceCredential'
import { UpdateServiceCredentialDocument } from '@/api/operations/adminResource/updateServiceCredential'
import { CredentialForm } from '@/components/domains/CredentialForm'
import { CopyBox } from '@/components/ssh/CopyBox'
import { StoredSecret } from '@/components/ssh/StoredSecret'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus, IconTrash } from '@/components/ui/icons'
import { NoteText } from '@/components/ui/NoteText'
import { credentialCreateFailure, credentialDeleteFailure, credentialUpdateFailure } from '@/domains/credentialMessages'
import { CREDENTIAL_KIND_LABEL, type CredentialFormValues, EMPTY_CREDENTIAL } from '@/domains/credentialSchema'
import { useToasts } from '@/lib/toasts'

export interface ListedCredential {
  readonly id: string
  readonly kind: ServiceCredentialKind
  readonly label: string
  readonly url?: string | null
  readonly username?: string | null
  /** What `revealSecret` takes. */
  readonly secretId: string
  readonly notes?: string | null
}

/** The one form that is open: a new credential's, or that of the one being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

interface ServiceCredentialsProps {
  service: { readonly id: string; readonly name: string; readonly credentials: readonly ListedCredential[] }
  /** Called after a credential was added, rewritten or deleted: the page asks the service again. */
  onChanged: () => void
}

/** The logins of one service (control panel, SFTP, FTP, API key, other), added, edited and deleted in place, one form at a time. */
export const ServiceCredentials = ({ service, onChanged }: ServiceCredentialsProps) => {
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

  const create = async (input: CredentialFormValues): Promise<string | null> => {
    const variables = { idService: service.id, input }
    const result = await client.mutation(CreateServiceCredentialDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createServiceCredential === undefined) return credentialCreateFailure(result.error)

    done()
    return null
  }

  // An empty secret is "no change": the key is not sent.
  const update = async (id: string, { secret, ...values }: CredentialFormValues): Promise<string | null> => {
    const input = secret === '' ? values : { ...values, secret }
    const result = await client.mutation(UpdateServiceCredentialDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateServiceCredential === undefined) return credentialUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (credential: ListedCredential) => {
    const result = await client.mutation(DeleteServiceCredentialDocument, { id: credential.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteServiceCredential !== true) {
      setRefusal(credentialDeleteFailure(result.error))
      return
    }

    setRefusal(null)
    toasts.show({ message: `Deleted the credential ${credential.label}.` })
    onChanged()
  }

  return (
    <section aria-label={`Credentials of ${service.name}`} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h5 className="text-sm font-semibold">{`Credentials of ${service.name}`}</h5>
        <IconButton
          label={`Add credential to ${service.name}`}
          tooltip="Add credential"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div role="group" aria-label="New credential" className="rounded-box border border-line bg-canvas p-3">
          <CredentialForm
            initial={EMPTY_CREDENTIAL}
            creating
            submitLabel="Save new credential"
            onSave={create}
            onCancel={close}
          />
        </div>
      ) : null}
      {refusal === null ? null : <FormError message={refusal} />}
      {service.credentials.length === 0 ? <p className="text-sm text-ink-muted">No credentials.</p> : null}
      {service.credentials.map((credential) => {
        const owner = `${credential.label} of ${service.name}`

        return (
          <div
            key={credential.id}
            role="group"
            aria-label={`Credential ${credential.label}`}
            className="flex flex-col gap-2 rounded-box border border-line p-3"
          >
            {editor?.kind === 'edit' && editor.id === credential.id ? (
              <CredentialForm
                initial={{
                  kind: credential.kind,
                  label: credential.label,
                  url: credential.url ?? '',
                  username: credential.username ?? '',
                  secret: '',
                  notes: credential.notes ?? ''
                }}
                creating={false}
                submitLabel="Save credential"
                onSave={(values) => update(credential.id, values)}
                onCancel={close}
              />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-semibold break-words">
                    {credential.label}
                    <Badge tone="neutral">{CREDENTIAL_KIND_LABEL[credential.kind]}</Badge>
                  </p>
                  <div className="flex gap-2">
                    <IconButton
                      label={`Edit credential ${owner}`}
                      tooltip="Edit credential"
                      onClick={() => {
                        open({ kind: 'edit', id: credential.id })
                      }}
                    >
                      <IconPen />
                    </IconButton>
                    <ConfirmDialog
                      trigger={
                        <IconButton variant="danger" label={`Delete credential ${owner}`} tooltip="Delete credential">
                          <IconTrash />
                        </IconButton>
                      }
                      title="Delete this credential?"
                      description={`${credential.label} and its stored secret will be deleted. This cannot be undone.`}
                      confirmText="Delete"
                      confirmLabel="Delete credential"
                      confirmIcon={<IconTrash />}
                      cancelLabel="Cancel deletion"
                      onConfirm={() => void remove(credential)}
                    />
                  </div>
                </div>
                {credential.url ? <CopyBox label="Address" copyName={`address of ${owner}`} text={credential.url} /> : null}
                {credential.username ? (
                  <CopyBox label="Username" copyName={`username of ${owner}`} text={credential.username} />
                ) : null}
                <StoredSecret secretId={credential.secretId} noun="secret" owner={owner} />
                {credential.notes ? (
                  <p className="text-sm">
                    <NoteText>{credential.notes}</NoteText>
                  </p>
                ) : null}
              </>
            )}
          </div>
        )
      })}
    </section>
  )
}

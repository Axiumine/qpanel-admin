import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { CreateSshIdentityDocument } from '@/api/operations/adminResource/createSshIdentity'
import { DeleteSshIdentityDocument } from '@/api/operations/adminResource/deleteSshIdentity'
import { SshIdentitiesDocument } from '@/api/operations/adminResource/sshIdentities'
import { UpdateSshIdentityDocument } from '@/api/operations/adminResource/updateSshIdentity'
import { KeyDetails } from '@/components/ssh/KeyDetails'
import type { SshKeySaveValues } from '@/components/ssh/SshKeyForm'
import { SshKeyForm } from '@/components/ssh/SshKeyForm'
import { Badge } from '@/components/ui/Badge'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { Pagination } from '@/components/ui/Pagination'
import { SearchBox } from '@/components/ui/SearchBox'
import { focusFirstField } from '@/lib/focusFirstField'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { EMPTY_SSH_KEY, sshKeyToFormInput } from '@/ssh/form'
import { SSH_IDENTITIES_LOAD_UNAVAILABLE, sshIdentityDeleteFailure, sshIdentitySaveFailure } from '@/ssh/messages'
import { KEY_KIND_LABEL } from '@/ssh/schemas'

/** The one form that is open: a new identity's, or that of the one being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

const usersOf = (count: number): string => `Used by ${String(count)} ${count === 1 ? 'user' : 'users'}`

/**
 * `/ssh-identities`: the keys that many SSH users share, a page at a time, each with its public texts, its stored secrets and how many users
 * have it. A user is linked to one on their server's page. Always asked of the service (`network-only`), and asked again after every change.
 */
export const SshIdentitiesPage = () => {
  const client = useClient()
  const toasts = useToasts()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [{ data, error }, reexecute] = useQuery({
    query: SshIdentitiesDocument,
    variables: { search: search === '' ? null : search, limit: PAGE_SIZE, offset: offsetOf(page) },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const { editor, problem, setProblem, open, close, done } = useOneEditor<Editor>(() => {
    reexecute()
  })

  const create = async (input: SshKeySaveValues): Promise<string | null> => {
    const result = await client.mutation(CreateSshIdentityDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createSshIdentity === undefined) return sshIdentitySaveFailure(result.error)

    done()
    return null
  }

  // An identity keeps its kind, as a key does: an update does not send it.
  const update = async (id: string, { kind: _kind, ...input }: SshKeySaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateSshIdentityDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateSshIdentity === undefined) return sshIdentitySaveFailure(result.error)

    done()
    return null
  }

  const remove = async (id: string, label: string) => {
    const result = await client.mutation(DeleteSshIdentityDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteSshIdentity !== true) {
      setProblem({ id, message: sshIdentityDeleteFailure(result.error) })
      // The identity is gone, or has users now: the list is behind. No other refusal reads again, which would drop the list and
      // the open form when the service is out of reach.
      const code = codeOf(result.error)
      if (code === ERROR_CODE.notFound || code === ERROR_CODE.conflict) reexecute()
      return
    }

    setProblem(null)
    toasts.show({ message: `Deleted the identity ${label}.` })
    reexecute()
  }

  const identities = data?.sshIdentities

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">SSH identities</h1>
        <IconButton
          variant="primary"
          label="New SSH identity"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>
      <p className="text-sm text-ink-muted">A key that many SSH users share. Link it to a user on the page of their server.</p>

      <SearchBox
        label="Search identities"
        value={search}
        onSearch={(term) => {
          setSearch(term)
          setPage(1)
        }}
      />

      {editor?.kind === 'add' ? (
        <div
          ref={focusFirstField}
          role="group"
          aria-label="New identity"
          className="rounded-box border border-line bg-surface p-4"
        >
          <SshKeyForm initial={EMPTY_SSH_KEY} saved={null} submitLabel="Save new identity" onSave={create} onCancel={close} />
        </div>
      ) : null}

      {problem === null ? null : <FormError message={problem.message} />}
      {error === undefined ? null : (
        <LoadFailure
          message={SSH_IDENTITIES_LOAD_UNAVAILABLE}
          onRetry={() => {
            reexecute()
          }}
        />
      )}
      {identities === undefined && error === undefined ? <Loading label="Loading the identities…" /> : null}

      {identities === undefined ? null : (
        <>
          {identities.total === 0 ? <p className="text-sm text-ink-muted">No identities found.</p> : null}
          <div className="card-grid wide-editor">
            {identities.items.map((identity) => (
              <article
                key={identity.id}
                aria-label={`Identity ${identity.label}`}
                className="flex flex-col gap-2 rounded-box border border-line bg-surface p-4"
              >
                {editor?.kind === 'edit' && editor.id === identity.id ? (
                  <SshKeyForm
                    initial={sshKeyToFormInput(identity)}
                    saved={{
                      hasPrivateKey: Boolean(identity.privateKeySecretId),
                      hasPassphrase: Boolean(identity.passphraseSecretId),
                      hasPin: Boolean(identity.pinSecretId)
                    }}
                    submitLabel="Save identity"
                    onSave={(values) => update(identity.id, values)}
                    onCancel={close}
                  />
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold break-words">{identity.label}</h2>
                        <Badge tone="neutral">{KEY_KIND_LABEL[identity.kind]}</Badge>
                        <span className="text-sm text-ink-muted">{usersOf(identity.userCount)}</span>
                      </div>
                      <div className="flex gap-2">
                        <IconButton
                          label={`Edit identity ${identity.label}`}
                          tooltip="Edit identity"
                          onClick={() => {
                            open({ kind: 'edit', id: identity.id })
                          }}
                        >
                          <IconPen />
                        </IconButton>
                        <DeleteButton
                          action="Delete identity"
                          label={`Delete identity ${identity.label}`}
                          title="Delete this identity?"
                          description={`${identity.label} and its stored secrets will be deleted. This cannot be undone.`}
                          onConfirm={() => void remove(identity.id, identity.label)}
                        />
                      </div>
                    </div>
                    <KeyDetails sshKey={identity} owner={identity.label} />
                  </>
                )}
              </article>
            ))}
          </div>
          <Pagination page={page} shown={identities.items.length} total={identities.total} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}

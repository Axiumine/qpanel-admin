import { useState } from 'react'
import { useClient } from 'urql'

import { accountToFormInput, EMPTY_ACCOUNT } from '@/accounts/form'
import { accountCreateFailure, accountDeleteFailure, accountUpdateFailure } from '@/accounts/messages'
import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateDbAccountDocument } from '@/api/operations/adminResource/createDbAccount'
import { DeleteDbAccountDocument } from '@/api/operations/adminResource/deleteDbAccount'
import { UpdateDbAccountDocument } from '@/api/operations/adminResource/updateDbAccount'
import type { AccountSaveValues } from '@/components/instances/AccountForm'
import { AccountForm } from '@/components/instances/AccountForm'
import { RevealPassword } from '@/components/instances/RevealPassword'
import { RoleChips } from '@/components/instances/RoleChips'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { FormError } from '@/components/ui/FormError'
import type { EngineName } from '@/instances/engines'

interface Account {
  readonly id: string
  readonly username: string
  readonly authDatabase?: string | null
  readonly hostPattern?: string | null
  readonly roles: readonly string[]
  readonly hasPassword: boolean
  readonly secretId?: string | null
  readonly unknownRoles: readonly string[]
  readonly notes?: string | null
}

export interface InstanceAccountsProps {
  /** The instance the accounts belong to: its id, and its engine, which decides what an account has. */
  instance: { readonly id: string; readonly engine: EngineName }
  /** The instance's management accounts, as the service answers them: never a password. */
  accounts: readonly Account[]
  /** Called after anything was added, rewritten or deleted: the page asks the service for the instance again. */
  onChanged: () => void
}

/** The one form that is open: the section has at most one at a time, and opening another drops the first. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly id: string }

/** A refusal of a delete, said under the account it was about. */
interface Problem {
  readonly id: string
  readonly message: string
}

/**
 * An instance's management accounts: the credentials the agency itself uses to administer it. Add, edit and delete work in place, one form
 * at a time, and each is followed by a new read of the instance (`onChanged`).
 *
 * An account with a stored password has a "Reveal" button (`RevealPassword`); opening it for editing swaps that component for the form,
 * which drops a revealed value with it.
 */
export const InstanceAccounts = ({ instance, accounts, onChanged }: InstanceAccountsProps) => {
  const client = useClient()
  const [editor, setEditor] = useState<Editor | null>(null)
  const [problem, setProblem] = useState<Problem | null>(null)

  const open = (next: Editor) => {
    setProblem(null)
    setEditor(next)
  }

  const close = () => {
    setEditor(null)
  }

  const done = () => {
    setEditor(null)
    onChanged()
  }

  const create = async (values: AccountSaveValues): Promise<string | null> => {
    const input = { idDbInstance: instance.id, ...values }
    const result = await client.mutation(CreateDbAccountDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createDbAccount === undefined) return accountCreateFailure(result.error)

    done()
    return null
  }

  const update = async (id: string, input: AccountSaveValues): Promise<string | null> => {
    const result = await client.mutation(UpdateDbAccountDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateDbAccount === undefined) return accountUpdateFailure(result.error)

    done()
    return null
  }

  const remove = async (id: string) => {
    const result = await client.mutation(DeleteDbAccountDocument, { id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteDbAccount !== true) {
      setProblem({ id, message: accountDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    onChanged()
  }

  return (
    <section aria-label="Management accounts" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Management accounts</h2>
        <Button
          variant="ghost"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          Add account
        </Button>
      </div>

      {editor?.kind === 'add' ? (
        <div className="rounded-box border border-line bg-surface p-4">
          <AccountForm
            engine={instance.engine}
            initial={EMPTY_ACCOUNT}
            initialRoles={[]}
            hasPassword={false}
            submitLabel="Create account"
            onSave={create}
            onCancel={close}
          />
        </div>
      ) : null}

      {accounts.length === 0 ? (
        <p className="text-sm text-ink-muted">No management accounts yet.</p>
      ) : (
        <ul aria-label="Instance accounts" className="flex flex-col gap-3">
          {accounts.map((account) => (
            <li key={account.id} className="flex flex-col gap-3 rounded-box border border-line bg-surface p-4">
              {editor?.kind === 'edit' && editor.id === account.id ? (
                <AccountForm
                  engine={instance.engine}
                  initial={accountToFormInput(account)}
                  initialRoles={account.roles}
                  hasPassword={account.hasPassword}
                  submitLabel="Save account"
                  onSave={(values) => update(account.id, values)}
                  onCancel={close}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{account.username}</h3>
                      <Badge tone="neutral">{account.hasPassword ? 'Password stored' : 'No password'}</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        aria-label={`Edit ${account.username}`}
                        onClick={() => {
                          open({ kind: 'edit', id: account.id })
                        }}
                      >
                        Edit
                      </Button>
                      <ConfirmDialog
                        trigger={
                          <Button variant="ghost" aria-label={`Delete ${account.username}`}>
                            Delete
                          </Button>
                        }
                        title="Delete this account?"
                        description="The account and its stored password will be deleted. This cannot be undone."
                        confirmLabel="Delete"
                        onConfirm={() => void remove(account.id)}
                      />
                    </div>
                  </div>
                  {account.authDatabase ? (
                    <p className="text-sm text-ink-muted">Authentication database: {account.authDatabase}</p>
                  ) : null}
                  {account.hostPattern ? <p className="text-sm text-ink-muted">Host part: {account.hostPattern}</p> : null}
                  {account.roles.length === 0 ? null : (
                    <RoleChips label={`Roles of ${account.username}`} roles={account.roles} unknown={account.unknownRoles} />
                  )}
                  {account.notes ? <p className="text-sm whitespace-pre-wrap">{account.notes}</p> : null}
                  {account.secretId ? <RevealPassword secretId={account.secretId} username={account.username} /> : null}
                </>
              )}

              {problem?.id === account.id ? <FormError message={problem.message} /> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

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
import type { Credential } from '@/components/instances/CredentialCard'
import { CredentialCard } from '@/components/instances/CredentialCard'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import type { EngineName } from '@/instances/engines'

export interface InstanceAccountsProps {
  /** The instance the accounts belong to: its id, and its engine, which decides what an account has. */
  instance: { readonly id: string; readonly engine: EngineName }
  /** The instance's management accounts, as the service answers them: never a password. */
  accounts: readonly Credential[]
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
 * An account is shown by `CredentialCard`: a stored password has a "Reveal" button and every account a "Connection" button; opening it for
 * editing swaps the card for the form, which drops a revealed value with it.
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
        <IconButton
          label="Add account"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div className="rounded-box border border-line bg-surface p-4">
          <AccountForm
            variant="account"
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
                  variant="account"
                  engine={instance.engine}
                  initial={accountToFormInput(account)}
                  initialRoles={account.roles}
                  hasPassword={account.hasPassword}
                  submitLabel="Save account"
                  onSave={(values) => update(account.id, values)}
                  onCancel={close}
                />
              ) : (
                <CredentialCard
                  kind="account"
                  credential={account}
                  onEdit={() => {
                    open({ kind: 'edit', id: account.id })
                  }}
                  onDelete={() => void remove(account.id)}
                />
              )}

              {problem?.id === account.id ? <FormError message={problem.message} /> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

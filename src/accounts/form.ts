import type { AccountFormInput } from '@/accounts/schemas'

/** The form of an account that does not exist yet. */
export const EMPTY_ACCOUNT: AccountFormInput = { username: '', authDatabase: '', hostPattern: '', password: '', notes: '' }

/** What a saved account puts in the form: a blank where it has no authentication database, host part or notes, and never a password. */
export const accountToFormInput = (account: {
  readonly username: string
  readonly authDatabase?: string | null
  readonly hostPattern?: string | null
  readonly notes?: string | null
}): AccountFormInput => ({
  username: account.username,
  authDatabase: account.authDatabase ?? '',
  hostPattern: account.hostPattern ?? '',
  password: '',
  notes: account.notes ?? ''
})

import * as AlertDialog from '@radix-ui/react-alert-dialog'
import type { ReactNode, SyntheticEvent } from 'react'
import { createContext, useContext, useRef, useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { ConfirmPasswordDocument } from '@/api/operations/adminResource/confirmPassword'
import { confirmPasswordFailure, PASSWORD_CONFIRM_WRONG } from '@/auth/accountMessages'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { IconCheck, IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { useErrorToast } from '@/lib/useErrorToast'

/** Asks the admin for the password again: `true` once the service accepted it, `false` when the admin gave up. */
export type AskPassword = () => Promise<boolean>

/** Where there is no provider (a test of one component) nobody can be asked, so the answer is "no". */
const ContextOfAsk = createContext<AskPassword>(() => Promise.resolve(false))

/** The way a component asks for the password again. A reveal that the service refused as `PASSWORD_REQUIRED` calls it, then asks again. */
export const useAskPassword = (): AskPassword => useContext(ContextOfAsk)

interface DialogProps {
  /** Said once, with the answer: the dialog is gone after it. */
  onDone: (confirmed: boolean) => void
}

/**
 * The dialog that asks. ⚠️ **The password lives in this component's state and nowhere else**, goes to the service with
 * `client.mutation(...).toPromise()` (never `useMutation`, whose result would keep the variables in a hook), is emptied after every
 * answer, and is never in a log, an error, a URL or a test name. A wrong one says one fixed sentence, in a toast and under the
 * field, and leaves the dialog open.
 *
 * It is Radix's `AlertDialog`, like every popup of the app: a click outside does not dismiss it, and the way out is the cross at the top
 * right corner.
 */
const PasswordDialog = ({ onDone }: DialogProps) => {
  const client = useClient()
  const [password, setPassword] = useState('')
  const report = useErrorToast()
  /** The last answer was "not your password": the one refusal that is about the field. */
  const [wrong, setWrong] = useState(false)
  const [sending, setSending] = useState(false)

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault()
    setSending(true)
    report(null)
    setWrong(false)

    const result = await client.mutation(ConfirmPasswordDocument, { password }, CTX_ADMIN_RESOURCE).toPromise()

    setPassword('')
    setSending(false)

    if (result.data?.confirmPassword === true) {
      onDone(true)
      return
    }

    const refusal = confirmPasswordFailure(result.error)
    report(refusal)
    setWrong(refusal === PASSWORD_CONFIRM_WRONG)
  }

  return (
    // Always open while it exists, and it has no trigger: the only change Radix can report is the one to closed (the cross, or Escape).
    <AlertDialog.Root
      open
      onOpenChange={() => {
        onDone(false)
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 bg-ink/40" />
        <AlertDialog.Content
          className="fixed top-1/2 left-1/2 w-[calc(100%-3rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-box border border-line bg-surface p-6 shadow-lg"
          // The tooltip of the focused cross is the topmost layer, so Radix gives it the Escape: this closes the dialog on that key too.
          onKeyDown={(event) => {
            if (event.key === 'Escape') onDone(false)
          }}
        >
          <div className="absolute top-2 right-2">
            <AlertDialog.Cancel asChild>
              <IconButton variant="bare" label="Cancel typing the password">
                <IconX />
              </IconButton>
            </AlertDialog.Cancel>
          </div>
          <AlertDialog.Title className="pr-8 text-lg font-semibold">Type your password</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm text-ink-muted">
            A stored password is shown only to someone who has just typed yours. It is asked again after ten minutes.
          </AlertDialog.Description>
          <form
            onSubmit={(event) => {
              void submit(event)
            }}
            noValidate
            className="mt-4 flex flex-col gap-4"
          >
            <PasswordField
              label="Password"
              subject="password"
              autoComplete="current-password"
              value={password}
              error={wrong ? PASSWORD_CONFIRM_WRONG : undefined}
              onChange={(event) => {
                setWrong(false)
                setPassword(event.target.value)
              }}
            />
            <div className="flex justify-end">
              <Button type="submit" aria-label="Confirm password" disabled={sending || password === ''}>
                <IconCheck />
                Confirm
              </Button>
            </div>
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

/**
 * Gives the signed-in pages a way to ask for the password again (`useAskPassword`). Asking twice at once is one dialog and one answer:
 * two reveals started together (a copy and an eye) wait for the same question, and get the same answer.
 */
export const PasswordConfirmProvider = ({ children }: { children: ReactNode }) => {
  const [asking, setAsking] = useState(false)
  /** Everybody who is waiting for the answer to the one dialog that is open. */
  const waiting = useRef<((confirmed: boolean) => void)[]>([])

  // Both are plain functions, not `useCallback`s: they reach the queue through a ref and the state through its setter, so an
  // older copy does the same as a new one and nothing keys on their identity (a dependency list here is one no test can tell apart).
  const ask: AskPassword = () =>
    new Promise<boolean>((resolve) => {
      waiting.current.push(resolve)
      setAsking(true)
    })

  const done = (confirmed: boolean) => {
    const everybody = waiting.current

    waiting.current = []
    setAsking(false)

    for (const settle of everybody) settle(confirmed)
  }

  return (
    <ContextOfAsk value={ask}>
      {children}
      {asking ? <PasswordDialog onDone={done} /> : null}
    </ContextOfAsk>
  )
}

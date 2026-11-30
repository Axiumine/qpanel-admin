import { MASK } from '@thedoctorweb_agency/qpanel-common/connection/types'
import type { ReactNode } from 'react'
import { useId, useLayoutEffect, useRef } from 'react'

import { NO_PASSWORD_STORED, nothingCopied, PASSWORD_COPIED } from '@/accounts/messages'
import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'
import { useCopyNotice } from '@/lib/useCopyNotice'

interface FieldProps {
  /** Whose password it is: it names the field, so that two on a page can be told apart. */
  owner: string
  /** What the field shows: the mask, the revealed password, or that there is none. */
  value: string
  /** Help under the field. */
  hint?: string | undefined
  /** The eye and the copy button. */
  children: ReactNode
}

/**
 * A read-only field with its two buttons. ⚠️ The text is put in the input's `value` property alone, never given to React: React writes
 * the value of an input it controls into the `value` attribute too, and a password does not go into the markup.
 */
const Field = ({ owner, value, hint, children }: FieldProps) => {
  const id = useId()
  const hintId = `${id}-hint`
  const input = useRef<HTMLInputElement>(null)

  // Before the browser draws, so that the field never shows what it held before.
  useLayoutEffect(() => {
    input.current!.value = value
  }, [value])

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        Password <span className="sr-only">of {owner}</span>
      </label>
      {/* Where there is no room beside the field the buttons go under it: the field is never squeezed to nothing. */}
      <div className="flex flex-wrap items-center gap-2">
        {/* A shown password is text like any other: nothing may check, complete, capitalise or correct it. */}
        <input
          ref={input}
          id={id}
          type="text"
          readOnly
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          aria-describedby={hint === undefined ? undefined : hintId}
          className="max-w-sm min-w-0 flex-1 basis-32 rounded-box border border-line bg-canvas px-3 py-2 font-mono text-sm"
        />
        {children}
      </div>
      {hint === undefined ? null : (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}

/** The field of a credential with no password: it says so, and its two buttons are off. */
const NoPassword = ({ owner }: { owner: string }) => (
  <Field owner={owner} value={NO_PASSWORD_STORED}>
    <IconButton label={`Show password of ${owner}`} tooltip={NO_PASSWORD_STORED} disabled>
      <IconEye />
    </IconButton>
    <IconButton label={`Copy password of ${owner}`} tooltip={NO_PASSWORD_STORED} disabled>
      <IconCopy />
    </IconButton>
  </Field>
)

/** The field of a stored password: the mask, until the eye reveals it. The value and its 30-second timer are `useSecretReveal`'s. */
const Stored = ({ secretId, owner }: { secretId: string; owner: string }) => {
  const { revealed, pending, problem, reveal, read, hide } = useSecretReveal(secretId)
  const { copy, copyWhenReady } = useCopyNotice()
  const hidden = revealed === null

  // What is shown is copied as it is. A masked password is asked for, goes to the clipboard and is kept nowhere: the field stays masked.
  const copyPassword = () => {
    if (revealed !== null) return copy(revealed, PASSWORD_COPIED)

    return copyWhenReady(async () => {
      const answer = await read()

      return 'problem' in answer ? { problem: nothingCopied(answer.problem) } : { text: answer.value }
    }, PASSWORD_COPIED)
  }

  return (
    <div className="flex flex-col gap-2">
      <Field
        owner={owner}
        value={revealed ?? MASK}
        hint={hidden ? undefined : `Hidden again after ${String(REVEAL_VISIBLE_MS / 1000)} seconds.`}
      >
        <IconButton
          label={`${hidden ? 'Show' : 'Hide'} password of ${owner}`}
          tooltip={hidden ? 'Show password' : 'Hide password'}
          disabled={pending}
          onClick={() => {
            if (hidden) void reveal()
            else hide()
          }}
        >
          {hidden ? <IconEye /> : <IconEyeOff />}
        </IconButton>
        <IconButton label={`Copy password of ${owner}`} tooltip="Copy password" onClick={() => void copyPassword()}>
          <IconCopy />
        </IconButton>
      </Field>
      {problem === null ? null : <FormError message={problem} />}
    </div>
  )
}

interface StoredPasswordProps {
  /** The `secretId` of the account or the user, which is what `revealSecret` takes; `null` when no password is stored. */
  secretId: string | null
  /** The username, with the database when the page lists several. */
  owner: string
}

/**
 * The password of a management account or of an application database user, wherever one is listed: always a read-only field, masked, with
 * an eye that reveals it (`revealSecret`) and hides it, and a button that copies it, revealed or not.
 */
export const StoredPassword = ({ secretId, owner }: StoredPasswordProps) =>
  // Another secret is another field: nothing revealed of the one before stays in it.
  secretId === null ? <NoPassword owner={owner} /> : <Stored key={secretId} secretId={secretId} owner={owner} />

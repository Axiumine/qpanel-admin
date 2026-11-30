import { MASK } from '@thedoctorweb_agency/qpanel-common/connection/types'
import type { ReactNode } from 'react'
import { useId } from 'react'

import { NO_PASSWORD_STORED, nothingCopied, PASSWORD_COPIED } from '@/accounts/messages'
import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'
import { useCopyNotice } from '@/lib/useCopyNotice'

interface LineProps {
  /** Whose password it is: it names the line, so that two on a page can be told apart. */
  owner: string
  /** The id of the sentence that says more of the line, when there is one. */
  describedBy?: string | undefined
  /** What the line says, then the eye and the copy button. */
  children: ReactNode
}

/** A password as it is shown: its text and, beside it, its two buttons. It is text, never a field: there is nothing to edit in place. */
const Line = ({ owner, describedBy, children }: LineProps) => (
  <div role="group" aria-label={`Password of ${owner}`} aria-describedby={describedBy} className="flex items-center gap-1">
    {children}
  </div>
)

/**
 * The line of a credential with no password: it says so, and its two buttons are off. A narrow table leaves them out: there is nothing
 * they could do, and the columns beside need the room.
 */
const NoPassword = ({ owner }: { owner: string }) => (
  <Line owner={owner}>
    <span className="mr-1 text-xs whitespace-nowrap text-ink-muted">{NO_PASSWORD_STORED}</span>
    <span className="flex gap-1 @max-3xl:hidden">
      <IconButton variant="bare" label={`Show password of ${owner}`} tooltip={NO_PASSWORD_STORED} disabled>
        <IconEye />
      </IconButton>
      <IconButton variant="bare" label={`Copy password of ${owner}`} tooltip={NO_PASSWORD_STORED} disabled>
        <IconCopy />
      </IconButton>
    </span>
  </Line>
)

/** The line of a stored password: the mask, until the eye reveals it. The value and its 30-second timer are `useSecretReveal`'s. */
const Stored = ({ secretId, owner }: { secretId: string; owner: string }) => {
  const { revealed, pending, problem, reveal, read, hide } = useSecretReveal(secretId)
  const { copy, copyWhenReady } = useCopyNotice()
  const hidden = revealed === null
  const hintId = useId()
  const hint = `Hidden again after ${String(REVEAL_VISIBLE_MS / 1000)} seconds.`

  // What is shown is copied as it is. A masked password is asked for, goes to the clipboard and is kept nowhere: the line stays masked.
  const copyPassword = () => {
    if (revealed !== null) return copy(revealed, PASSWORD_COPIED)

    return copyWhenReady(async () => {
      const answer = await read()

      return 'problem' in answer ? { problem: nothingCopied(answer.problem) } : { text: answer.value }
    }, PASSWORD_COPIED)
  }

  return (
    <div className="flex flex-col gap-1">
      <Line owner={owner} describedBy={hidden ? undefined : hintId}>
        {/* ⚠️ The password is a text of the page here and nowhere else: never in an attribute. No browser translates it away. */}
        {/*
          Whole, its spaces as they are: the cell grows to hold it on one line, up to the room a password may take of its table (the box
          around the table is the measure), and a longer one goes on in the lines below.
        */}
        <span
          translate="no"
          title={hidden ? undefined : hint}
          className="mr-1 w-max max-w-[max(8rem,calc(100cqw-44rem))] font-mono break-all whitespace-pre-wrap"
        >
          {revealed ?? MASK}
        </span>
        <IconButton
          variant="bare"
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
        <IconButton
          variant="bare"
          label={`Copy password of ${owner}`}
          tooltip="Copy password"
          onClick={() => void copyPassword()}
        >
          <IconCopy />
        </IconButton>
      </Line>
      {/* Said to a screen reader, and by the text's own tooltip: a line of its own would make the row two. */}
      {hidden ? null : (
        <p id={hintId} className="sr-only">
          {hint}
        </p>
      )}
      {problem === null ? null : (
        <div className="max-w-64 whitespace-normal">
          <FormError message={problem} />
        </div>
      )}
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
 * The password of a management account or of an application database user, wherever one is listed: always text, masked, with an eye
 * that reveals it (`revealSecret`) and hides it, and a button that copies it, revealed or not.
 */
export const StoredPassword = ({ secretId, owner }: StoredPasswordProps) =>
  // Another secret is another line: nothing revealed of the one before stays in it.
  secretId === null ? <NoPassword owner={owner} /> : <Stored key={secretId} secretId={secretId} owner={owner} />

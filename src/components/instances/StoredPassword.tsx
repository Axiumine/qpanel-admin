import { MASK } from '@axiumine/qpanel-common/connection/types'
import type { ReactNode } from 'react'
import { useId } from 'react'

import { revealFailureFor, secretSentences } from '@/accounts/messages'
import { useCopySecret } from '@/accounts/useCopySecret'
import { REVEAL_VISIBLE_MS, useSecretReveal } from '@/accounts/useSecretReveal'
import { IconButton } from '@/components/ui/IconButton'
import { IconCopy, IconEye, IconEyeOff } from '@/components/ui/icons'
import type { EngineWords } from '@/instances/words'
import { PLAIN_WORDS } from '@/instances/words'

interface LineProps {
  /** Whose password it is: it names the line, so that two on a page can be told apart. */
  owner: string
  /** What the secret is called. */
  words: EngineWords
  /** The id of the sentence that says more of the line, when there is one. */
  describedBy?: string | undefined
  /** What the line says, then the eye and the copy button. */
  children: ReactNode
}

/** A password as it is shown: its text and, beside it, its two buttons. It is text, never a field: there is nothing to edit in place. */
const Line = ({ owner, words, describedBy, children }: LineProps) => (
  <div
    role="group"
    aria-label={`${words.secretLabel} of ${owner}`}
    aria-describedby={describedBy}
    className="flex items-center gap-1"
  >
    {children}
  </div>
)

/**
 * The line of a credential with no password: it says so, and its two buttons are off. A narrow table leaves them out: there is nothing
 * they could do, and the columns beside need the room.
 */
const NoPassword = ({ owner, words }: { owner: string; words: EngineWords }) => {
  const { none } = secretSentences(words)

  return (
    <Line owner={owner} words={words}>
      <span className="mr-1 text-xs whitespace-nowrap text-ink-muted">{none}</span>
      <span className="flex gap-1 @max-3xl:hidden">
        <IconButton variant="bare" label={`Show ${words.secret} of ${owner}`} tooltip={none} disabled>
          <IconEye />
        </IconButton>
        <IconButton variant="bare" label={`Copy ${words.secret} of ${owner}`} tooltip={none} disabled>
          <IconCopy />
        </IconButton>
      </span>
    </Line>
  )
}

/** The line of a stored password: the mask, until the eye reveals it. The value and its 30-second timer are `useSecretReveal`'s. */
const Stored = ({ secretId, owner, words }: { secretId: string; owner: string; words: EngineWords }) => {
  const { revealed, pending, reveal, read, hide } = useSecretReveal(secretId, revealFailureFor(words))
  const copyPassword = useCopySecret({ revealed, read }, secretSentences(words).copied)
  const hidden = revealed === null
  const hintId = useId()
  const hint = `Hidden again after ${String(REVEAL_VISIBLE_MS / 1000)} seconds.`

  return (
    <div className="flex flex-col gap-1">
      <Line owner={owner} words={words} describedBy={hidden ? undefined : hintId}>
        {/* ⚠️ The password is a text of the page here and nowhere else: never in an attribute. No browser translates it away. */}
        {/*
          Whole, its spaces as they are: the cell grows to hold it on one line, up to the room a password may take of its table (the box
          around the table is the measure), and a longer one goes on in the lines below.
        */}
        <span
          translate="no"
          title={hidden ? undefined : hint}
          className="mr-1 w-max max-w-[max(8rem,calc(100cqw-48rem))] font-mono break-all whitespace-pre-wrap"
        >
          {revealed ?? MASK}
        </span>
        <IconButton
          variant="bare"
          label={`${hidden ? 'Show' : 'Hide'} ${words.secret} of ${owner}`}
          tooltip={hidden ? `Show ${words.secret}` : `Hide ${words.secret}`}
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
          label={`Copy ${words.secret} of ${owner}`}
          tooltip={`Copy ${words.secret}`}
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
    </div>
  )
}

interface StoredPasswordProps {
  /** The `secretId` of the account or the user, which is what `revealSecret` takes; `null` when no password is stored. */
  secretId: string | null
  /** The username, with the database when the page lists several. */
  owner: string
  /** What the secret is called: a password, unless an engine says otherwise (`ENGINE_WORDS`). */
  words?: EngineWords
}

/**
 * The password of a management account or of an application database user, wherever one is listed: always text, masked, with an eye
 * that reveals it (`revealSecret`) and hides it, and a button that copies it, revealed or not. A Qdrant credential's is its API key.
 */
export const StoredPassword = ({ secretId, owner, words = PLAIN_WORDS }: StoredPasswordProps) =>
  // Another secret is another line: nothing revealed of the one before stays in it.
  secretId === null ? (
    <NoPassword owner={owner} words={words} />
  ) : (
    <Stored key={secretId} secretId={secretId} owner={owner} words={words} />
  )

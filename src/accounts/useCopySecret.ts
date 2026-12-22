import { nothingCopied } from '@/accounts/messages'
import type { SecretReveal } from '@/accounts/useSecretReveal'
import { useCopyNotice } from '@/lib/useCopyNotice'

/**
 * The copy button of a stored secret. What is shown is copied as it is; a masked secret is asked for, goes to the clipboard and is kept
 * nowhere, and the line stays masked. `done` is what the toast says when it worked.
 */
export const useCopySecret = ({ revealed, read }: Pick<SecretReveal, 'revealed' | 'read'>, done: string) => {
  const { copy, copyWhenReady } = useCopyNotice()

  return () => {
    if (revealed !== null) return copy(revealed, done)

    return copyWhenReady(async () => {
      const answer = await read()

      return 'problem' in answer ? { problem: nothingCopied(answer.problem) } : { text: answer.value }
    }, done)
  }
}

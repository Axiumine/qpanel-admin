import type { ConnectionOutput, OutputKind } from '@axiumine/qpanel-common/connection/types'

import { nothingCopied, secretSentences } from '@/accounts/messages'
import type { SecretAnswer } from '@/accounts/useSecretReveal'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconCopy } from '@/components/ui/icons'
import type { ConnectionDescription } from '@/connection/describe'
import { connectionOutputs } from '@/connection/outputs'
import { databaseSentences } from '@/databases/messages'
import { ENGINE_OF_KEY } from '@/instances/engines'
import { ENGINE_WORDS } from '@/instances/words'
import type { CopyText } from '@/lib/useCopyNotice'
import { useCopyNotice } from '@/lib/useCopyNotice'

/** The groups the outputs are shown in, in this order, each with its title: the library's `kind` of an output. */
const KIND_TITLE: Readonly<Record<OutputKind, string>> = {
  uri: 'Connection strings',
  command: 'Commands',
  env: 'Environment variables',
  snippet: 'Code',
  script: 'Create script'
}

const KIND_ORDER: readonly OutputKind[] = ['uri', 'command', 'env', 'snippet', 'script']

interface ConnectionOutputsProps {
  description: ConnectionDescription
  /** The revealed password, or `null`: then every output carries the library's fixed mask where the password goes. */
  password: string | null
  /** Asks for the stored password, to copy an output while it is not revealed; `null` when none is stored. */
  readPassword: (() => Promise<SecretAnswer>) | null
}

/**
 * The connection strings, commands, environment blocks, driver snippets and create script of one credential (`connectionOutputs`),
 * grouped by kind, each in a box with its Copy button inside it. When the library can write none, one fixed sentence says so, which quotes
 * nothing.
 *
 * What is copied is what can be used: an output that carries the password is copied with it, revealed or not. While it is not, Copy asks
 * for the password, puts it in that one output on its way to the clipboard and keeps it nowhere; the screen stays masked, and when the
 * password cannot be had nothing is copied. With no password stored the mask is copied, and the notice says to replace it.
 *
 * ⚠️ With a `password` the texts hold it: they are built on every render and kept nowhere (no state, no cache, no log), so they go the
 * moment the caller stops passing the password.
 */
export const ConnectionOutputs = ({ description, password, readPassword }: ConnectionOutputsProps) => {
  const { copy, copyWhenReady } = useCopyNotice()
  const outputs = connectionOutputs(description, password)
  const engine = ENGINE_OF_KEY[description.instance.engine]
  const unwritable = databaseSentences(engine).connectionUnwritable

  /** The text of the output with this id, with the stored password in it. */
  const withPassword = async (id: string, read: () => Promise<SecretAnswer>): Promise<CopyText> => {
    const answer = await read()

    if ('problem' in answer) return { problem: nothingCopied(answer.problem) }

    const rebuilt = connectionOutputs(description, answer.value)

    if (rebuilt === null) return { problem: nothingCopied(unwritable) }

    // The same ids come back with a password as without one (the library's promise).
    return { text: rebuilt.find((output) => output.id === id)!.text }
  }

  const copyOutput = ({ id, text, secret }: ConnectionOutput) => {
    if (!secret || password !== null) return copy(text)
    if (readPassword === null) return copy(text, secretSentences(ENGINE_WORDS[engine]).copiedWithout)

    return copyWhenReady(() => withPassword(id, readPassword))
  }

  if (outputs === null) return <ContentError message={unwritable} />

  return (
    <div className="flex flex-col gap-4">
      {KIND_ORDER.map((kind) => {
        const group = outputs.filter((output) => output.kind === kind)

        return group.length === 0 ? null : (
          <section key={kind} aria-label={KIND_TITLE[kind]} className="flex flex-col gap-2">
            <p className="text-sm font-semibold">{KIND_TITLE[kind]}</p>
            {group.map((output) => (
              <div key={output.id} className="flex flex-col gap-1">
                <span className="text-xs text-ink-muted">{output.label}</span>
                {/* The box of the text, with its copy button inside it, at the top right corner. */}
                <div className="flex items-start rounded-box border border-line bg-surface">
                  {/* It may hold a password: no browser translates it, which would send it away. */}
                  <pre translate="no" className="min-w-0 flex-1 p-2.5 text-xs break-all whitespace-pre-wrap">
                    <code>{output.text}</code>
                  </pre>
                  <IconButton variant="bare" label={`Copy ${output.label}`} onClick={() => void copyOutput(output)}>
                    <IconCopy />
                  </IconButton>
                </div>
              </div>
            ))}
          </section>
        )
      })}
    </div>
  )
}

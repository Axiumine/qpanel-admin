import { buildConnectionOutputs } from '@thedoctorweb_agency/qpanel-common/connection/outputs'
import type { ConnectionOutput, OutputKind } from '@thedoctorweb_agency/qpanel-common/connection/types'

import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/FormError'
import type { ConnectionDescription } from '@/connection/describe'
import { CONNECTION_UNWRITABLE } from '@/databases/messages'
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

/**
 * Every output of qpanel-common's `buildConnectionOutputs` for this credential, or `null` when the library cannot write them safely (no
 * node, a host or a port it refuses, a user name or a password it cannot carry). Its error never quotes a value, and neither does this:
 * the caller says one fixed sentence.
 */
const build = (description: ConnectionDescription, password: string | null): readonly ConnectionOutput[] | null => {
  try {
    return buildConnectionOutputs({ ...description, password })
  } catch {
    return null
  }
}

interface ConnectionOutputsProps {
  description: ConnectionDescription
  /** The revealed password, or `null`: then every output carries the library's fixed mask where the password goes. */
  password: string | null
}

/**
 * The connection strings, commands, environment blocks, driver snippets and create script of one credential, grouped by kind, each with
 * a Copy button. ⚠️ With a `password` the texts hold it: they are built on every render and kept nowhere (no state, no cache, no log),
 * so they go the moment the caller stops passing the password.
 */
export const ConnectionOutputs = ({ description, password }: ConnectionOutputsProps) => {
  const { notice, copy } = useCopyNotice()
  const outputs = build(description, password)

  if (outputs === null) return <FormError message={CONNECTION_UNWRITABLE} />

  return (
    <div className="flex flex-col gap-4">
      {KIND_ORDER.map((kind) => {
        const group = outputs.filter((output) => output.kind === kind)

        return group.length === 0 ? null : (
          <section key={kind} aria-label={KIND_TITLE[kind]} className="flex flex-col gap-2">
            <p className="text-sm font-semibold">{KIND_TITLE[kind]}</p>
            {group.map((output) => (
              <div key={output.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-muted">{output.label}</span>
                  <Button variant="ghost" aria-label={`Copy ${output.label}`} onClick={() => void copy(output.text)}>
                    Copy
                  </Button>
                </div>
                <pre className="overflow-x-auto rounded-box border border-line bg-surface p-2 text-xs break-all whitespace-pre-wrap">
                  <code>{output.text}</code>
                </pre>
              </div>
            ))}
          </section>
        )
      })}
      {notice === null ? null : (
        <p role="status" className="text-xs text-ink-muted">
          {notice}
        </p>
      )}
    </div>
  )
}

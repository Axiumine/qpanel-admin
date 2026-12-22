import type { KnockSequenceKind } from '@gql/adminResource/graphql'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { KnockServerDocument } from '@/api/operations/adminResource/knockServer'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconLock, IconLockOpen } from '@/components/ui/icons'
import { useToasts } from '@/lib/toasts'
import { useSaveFailure } from '@/lib/useSaveFailure'
import { knockFailure, knockSent } from '@/ssh/messages'
import type { SshEndpoint } from '@/ssh/outputs'

/**
 * Whether a knock of this server is being sent, and its setter. One for the whole server, held above the users' cards: two sequences
 * sent together mix their packets, and neither opens the port.
 */
export type Knocking = readonly [boolean, (sending: boolean) => void]

interface KnockButtonsProps {
  knocking: Knocking
  idServer: string
  serverName: string
  endpoint: SshEndpoint
}

/**
 * The buttons that have qPanel itself send a server's knock: one for the sequence that opens its SSH port and, when it has one, one
 * for the sequence that closes it. Only for a server that knocks and is reached directly. The packets go to the stored main address,
 * whatever address the commands are written for. ⚠️ What is said afterwards is that they were sent: nothing tells whether the port
 * opened.
 */
export const KnockButtons = ({ knocking, idServer, serverName, endpoint }: KnockButtonsProps) => {
  const client = useClient()
  const toasts = useToasts()
  const [sending, setSending] = knocking
  const [failure, setFailure] = useSaveFailure()

  if (endpoint.jumps.length > 0 || endpoint.knockSequence.length === 0) return null

  const send = async (sequence: KnockSequenceKind) => {
    setSending(true)
    setFailure(null)
    const result = await client.mutation(KnockServerDocument, { idServer, sequence }, CTX_ADMIN_RESOURCE).toPromise()

    setSending(false)

    if (result.data?.knockServer !== true) {
      setFailure(knockFailure(result.error))
      return
    }

    toasts.show({ message: knockSent(sequence, serverName) })
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <IconButton
          label={`Send knock to open the SSH port of ${serverName}`}
          tooltip="Send knock (open)"
          disabled={sending}
          onClick={() => void send('OPEN')}
        >
          <IconLockOpen />
        </IconButton>
        {endpoint.knockCloseSequence.length === 0 ? null : (
          <IconButton
            label={`Send knock to close the SSH port of ${serverName}`}
            tooltip="Send knock (close)"
            disabled={sending}
            onClick={() => void send('CLOSE')}
          >
            <IconLock />
          </IconButton>
        )}
        <span className="text-xs text-ink-muted">{`qPanel sends the knock to ${endpoint.host}.`}</span>
      </div>
      {failure === null ? null : <FormError message={failure} />}
    </div>
  )
}

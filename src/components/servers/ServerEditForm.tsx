import { useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { codeOf, ERROR_CODE } from '@/api/errors'
import { ServerHardwareDocument } from '@/api/operations/adminResource/serverHardware'
import { ServerForm } from '@/components/servers/ServerForm'
import { ContentError } from '@/components/ui/ErrorToast'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import type { ServerAddresses } from '@/servers/addresses'
import { serverToFormInput } from '@/servers/form'
import { SERVER_GONE, SERVERS_LOAD_UNAVAILABLE } from '@/servers/messages'
import type { ServerFormValues } from '@/servers/schemas'

interface ServerEditFormProps {
  /** The server as the list has it. */
  server: ServerAddresses & { readonly id: string; readonly name: string; readonly notes?: string | null }
  onSave: (values: ServerFormValues) => Promise<string | null>
  onCancel: () => void
}

/** The form of an existing server, built once its hardware has been read, because it starts from what is saved. */
export const ServerEditForm = ({ server, onSave, onCancel }: ServerEditFormProps) => {
  const [{ data, error }] = useQuery({
    query: ServerHardwareDocument,
    variables: { id: server.id },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const hardware = data?.server

  if (hardware === undefined) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <IconButton label="Cancel server form" onClick={onCancel}>
            <IconX />
          </IconButton>
        </div>
        {error === undefined ? (
          <Loading label="Loading the server…" />
        ) : (
          <ContentError message={codeOf(error) === ERROR_CODE.notFound ? SERVER_GONE : SERVERS_LOAD_UNAVAILABLE} cause={error} />
        )}
      </div>
    )
  }

  return (
    <ServerForm
      initial={serverToFormInput({ ...server, ...hardware })}
      isoImage={hardware.isoImage ?? null}
      gpus={hardware.gpus}
      submitLabel="Save server"
      onSave={onSave}
      onCancel={onCancel}
    />
  )
}

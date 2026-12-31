import type { ServerSortField } from '@gql/adminResource/graphql'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateServerDocument } from '@/api/operations/adminResource/createServer'
import { ServersDocument } from '@/api/operations/adminResource/servers'
import { ServerForm } from '@/components/servers/ServerForm'
import { type ServerEditor, ServerTable } from '@/components/servers/ServerTable'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { focusFirstField } from '@/lib/focusFirstField'
import { useOneEditor } from '@/lib/useOneEditor'
import { toFilterInput } from '@/lists/filters'
import { offsetOf, PAGE_SIZE } from '@/lists/listState'
import { useSortedPaging } from '@/lists/useSortedPaging'
import { EMPTY_SERVER } from '@/servers/form'
import { SERVER_FILTERS } from '@/servers/list'
import { serverCreateFailure } from '@/servers/messages'
import type { ServerFormValues } from '@/servers/schemas'

/**
 * The servers of one datacenter: the machines a service can run on. A table (`ServerTable`); a server is added, edited or deleted in
 * place, with one form open at a time, and every change is followed by a new read, which always asks the service (`network-only`).
 */
export const DatacenterServers = ({ idDatacenter }: { idDatacenter: string }) => {
  const client = useClient()
  const paging = useSortedPaging<ServerSortField>()

  const [{ data, error, fetching }, reexecute] = useQuery({
    query: ServersDocument,
    variables: {
      idDatacenter,
      filter: toFilterInput(SERVER_FILTERS, paging.applied),
      sort: [...paging.sort],
      limit: PAGE_SIZE,
      offset: offsetOf(paging.page)
    },
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  const editing = useOneEditor<ServerEditor>(reexecute)
  const { editor, open, close, done } = editing

  const create = async (values: ServerFormValues): Promise<string | null> => {
    const input = { idDatacenter, ...values }
    const result = await client.mutation(CreateServerDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createServer === undefined) return serverCreateFailure(result.error)

    done()
    return null
  }

  return (
    <section aria-label="Servers" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">Servers</h2>
        <IconButton
          variant="primary"
          label="Add server"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div
          ref={focusFirstField}
          role="group"
          aria-label="New server"
          className="rounded-box border border-line bg-surface p-4"
        >
          <ServerForm initial={EMPTY_SERVER} submitLabel="Save new server" onSave={create} onCancel={close} />
        </div>
      ) : null}

      <ServerTable list={data?.servers} error={error} fetching={fetching} reread={reexecute} paging={paging} editing={editing} />
    </section>
  )
}

import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateGpuDocument } from '@/api/operations/adminResource/createGpu'
import { DeleteGpuDocument } from '@/api/operations/adminResource/deleteGpu'
import { GpusDocument } from '@/api/operations/adminResource/gpus'
import { UpdateGpuDocument } from '@/api/operations/adminResource/updateGpu'
import { GpuForm } from '@/components/gpus/GpuForm'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { gpuDeleteFailure, GPUS_LOAD_UNAVAILABLE, gpuSaveFailure } from '@/gpus/messages'
import type { GpuFormValues } from '@/gpus/schemas'
import { focusFirstField } from '@/lib/focusFirstField'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'

interface Row {
  readonly id: string
  readonly name: string
}

/** The one form that is open: a new model's, or that of the model being renamed. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly gpu: Row }

/** `/settings/gpus`: the GPU models a server can have, listed, added, renamed and deleted in place, with one form open at a time. */
export const GpusPage = () => {
  const client = useClient()
  const toasts = useToasts()
  const [{ data, error }, reexecute] = useQuery({
    query: GpusDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const { editor, problem, setProblem, open, close, done } = useOneEditor<Editor>(reexecute)

  const create = async (input: GpuFormValues): Promise<string | null> => {
    const result = await client.mutation(CreateGpuDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createGpu === undefined) return gpuSaveFailure(result.error)

    done()
    return null
  }

  const update = async (id: string, input: GpuFormValues): Promise<string | null> => {
    const result = await client.mutation(UpdateGpuDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateGpu === undefined) return gpuSaveFailure(result.error)

    done()
    return null
  }

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteGpuDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteGpu !== true) {
      setProblem({ id: row.id, message: gpuDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    toasts.show({ message: `Deleted ${row.name}.` })
    reexecute()
  }

  const gpus = data?.gpus

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">GPUs</h1>
        <IconButton
          variant="primary"
          label="Add GPU model"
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
          aria-label="New GPU model"
          className="rounded-box border border-line bg-surface p-6"
        >
          <GpuForm initial="" submitLabel="Save new GPU model" onSave={create} onCancel={close} />
        </div>
      ) : null}
      {editor?.kind === 'edit' ? (
        <div role="group" aria-label={`GPU model ${editor.gpu.name}`} className="rounded-box border border-line bg-surface p-6">
          <GpuForm
            key={editor.gpu.id}
            initial={editor.gpu.name}
            submitLabel="Save GPU model"
            onSave={(values) => update(editor.gpu.id, values)}
            onCancel={close}
          />
        </div>
      ) : null}

      {problem === null ? null : <FormError message={problem.message} />}
      {error === undefined ? null : (
        <LoadFailure
          message={GPUS_LOAD_UNAVAILABLE}
          onRetry={() => {
            reexecute()
          }}
        />
      )}
      {gpus === undefined && error === undefined ? <Loading label="Loading the GPU models…" /> : null}
      {gpus === undefined ? null : gpus.total === 0 ? (
        <p className="text-sm text-ink-muted">No GPU models yet.</p>
      ) : (
        <ul
          aria-label="GPU models"
          className="flex flex-col divide-y divide-line rounded-box border border-line bg-surface px-6"
        >
          {gpus.items.map((gpu) => (
            <li key={gpu.id} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 text-sm break-words">{gpu.name}</span>
              <IconButton
                label={`Rename GPU model ${gpu.name}`}
                tooltip="Rename GPU model"
                onClick={() => {
                  open({ kind: 'edit', gpu })
                }}
              >
                <IconPen />
              </IconButton>
              <DeleteButton
                action="Delete GPU model"
                label={`Delete GPU model ${gpu.name}`}
                title="Delete this GPU model?"
                description={`${gpu.name} will be deleted. This cannot be undone.`}
                onConfirm={() => void remove(gpu)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

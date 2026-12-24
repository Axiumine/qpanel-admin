import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { CreateIsoImageDocument } from '@/api/operations/adminResource/createIsoImage'
import { DeleteIsoImageDocument } from '@/api/operations/adminResource/deleteIsoImage'
import { IsoImagesDocument } from '@/api/operations/adminResource/isoImages'
import { UpdateIsoImageDocument } from '@/api/operations/adminResource/updateIsoImage'
import { IsoImageForm } from '@/components/isoImages/IsoImageForm'
import { DeleteButton } from '@/components/ui/DeleteButton'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconPen, IconPlus } from '@/components/ui/icons'
import { LoadFailure } from '@/components/ui/LoadFailure'
import { Loading } from '@/components/ui/Loading'
import { ISO_IMAGES_LOAD_UNAVAILABLE, isoImageDeleteFailure, isoImageSaveFailure } from '@/isoImages/messages'
import type { IsoImageFormValues } from '@/isoImages/schemas'
import { focusFirstField } from '@/lib/focusFirstField'
import { useToasts } from '@/lib/toasts'
import { useOneEditor } from '@/lib/useOneEditor'
import type { IconChange } from '@/registrars/iconChange'
import { iconVariables } from '@/registrars/iconChange'

interface Row {
  readonly id: string
  readonly name: string
  readonly imageDataUrl?: string | null
}

/** The one form that is open: a new image's, or that of the image being edited. */
type Editor = { readonly kind: 'add' } | { readonly kind: 'edit'; readonly image: Row }

/** The `image` of the inputs: absent keeps the picture (an `undefined` is not sent), `null` removes it, an object replaces it. */
const imageVariables = (change: IconChange) => ({ image: iconVariables(change).icon })

/** The ISO images a server can be installed from: listed, added, edited and deleted in place, with one form open at a time. */
export const IsoImageList = () => {
  const client = useClient()
  const toasts = useToasts()
  const [{ data, error }, reexecute] = useQuery({
    query: IsoImagesDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })
  const { editor, problem, setProblem, open, close, done } = useOneEditor<Editor>(reexecute)

  const create = async (values: IsoImageFormValues, icon: IconChange): Promise<string | null> => {
    const input = { ...values, ...imageVariables(icon) }
    const result = await client.mutation(CreateIsoImageDocument, { input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.createIsoImage === undefined) return isoImageSaveFailure(result.error)

    done()
    return null
  }

  const update = async (id: string, values: IsoImageFormValues, icon: IconChange): Promise<string | null> => {
    const input = { ...values, ...imageVariables(icon) }
    const result = await client.mutation(UpdateIsoImageDocument, { id, input }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.updateIsoImage === undefined) return isoImageSaveFailure(result.error)

    done()
    return null
  }

  const remove = async (row: Row) => {
    const result = await client.mutation(DeleteIsoImageDocument, { id: row.id }, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.deleteIsoImage !== true) {
      setProblem({ id: row.id, message: isoImageDeleteFailure(result.error) })
      return
    }

    setProblem(null)
    toasts.show({ message: `Deleted ${row.name}.` })
    reexecute()
  }

  const images = data?.isoImages

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <IconButton
          variant="primary"
          label="Add ISO image"
          onClick={() => {
            open({ kind: 'add' })
          }}
        >
          <IconPlus />
        </IconButton>
      </div>

      {editor?.kind === 'add' ? (
        <div ref={focusFirstField} role="group" aria-label="New ISO image">
          <IsoImageForm
            initial={{ name: '', imageDataUrl: null }}
            submitLabel="Save new ISO image"
            onSave={create}
            onCancel={close}
          />
        </div>
      ) : null}
      {editor?.kind === 'edit' ? (
        <div role="group" aria-label={`ISO image ${editor.image.name}`}>
          <IsoImageForm
            key={editor.image.id}
            initial={{ name: editor.image.name, imageDataUrl: editor.image.imageDataUrl ?? null }}
            submitLabel="Save ISO image"
            onSave={(values, icon) => update(editor.image.id, values, icon)}
            onCancel={close}
          />
        </div>
      ) : null}

      {problem === null ? null : <FormError message={problem.message} />}
      {error === undefined ? null : (
        <LoadFailure
          message={ISO_IMAGES_LOAD_UNAVAILABLE}
          onRetry={() => {
            reexecute()
          }}
        />
      )}
      {images === undefined && error === undefined ? <Loading label="Loading the ISO images…" /> : null}
      {images === undefined ? null : images.total === 0 ? (
        <p className="text-sm text-ink-muted">No ISO images yet.</p>
      ) : (
        <ul aria-label="ISO images" className="flex flex-col divide-y divide-line">
          {images.items.map((image) => (
            <li key={image.id} className="flex items-center gap-3 py-2">
              <span className="flex size-8 shrink-0">
                {image.imageDataUrl == null ? null : <img src={image.imageDataUrl} alt="" className="size-8 object-contain" />}
              </span>
              <span className="min-w-0 flex-1 text-sm break-words">{image.name}</span>
              <IconButton
                label={`Edit ISO image ${image.name}`}
                tooltip="Edit ISO image"
                onClick={() => {
                  open({ kind: 'edit', image })
                }}
              >
                <IconPen />
              </IconButton>
              <DeleteButton
                action="Delete ISO image"
                label={`Delete ISO image ${image.name}`}
                title="Delete this ISO image?"
                description={`${image.name} will be deleted. This cannot be undone.`}
                onConfirm={() => void remove(image)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

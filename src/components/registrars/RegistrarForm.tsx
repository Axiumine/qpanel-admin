import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import type { ChangeEvent } from 'react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconTrash, IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { useSaveFailure } from '@/lib/useSaveFailure'
import { prepareIcon } from '@/registrars/icon'
import type { IconChange } from '@/registrars/iconChange'
import { shownIcon } from '@/registrars/iconChange'
import type { RegistrarFormInput, RegistrarFormValues } from '@/registrars/schemas'
import { registrarSchema } from '@/registrars/schemas'

export interface RegistrarFormProps {
  /** What the form starts with: the registrar being edited, or nothing for a new one. */
  initial: { readonly name: string; readonly websiteUrl: string; readonly iconDataUrl: string | null }
  submitLabel: string
  /** Saves the registrar and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (values: RegistrarFormValues, icon: IconChange) => Promise<string | null>
}

const KEEP: IconChange = { kind: 'keep' }
const REMOVE: IconChange = { kind: 'remove' }

/**
 * The registrar form, for a new registrar and for an existing one.
 *
 * The icon is not a form field: it is what the admin has done to it (`IconChange`) and a message about the file they last chose. A
 * chosen file is checked (type, size) before it is read, cut to a square when it is not one, then read once into component state as
 * `{ mime, base64 }` (`prepareIcon`); the file input itself is emptied at once, so that choosing the same file again after removing
 * it is a change the browser reports.
 *
 * That takes a while, and only the last thing the admin did counts: a file that is ready after another was chosen, or after "Remove
 * icon", is dropped. Until the file is ready the form cannot be saved.
 */
export const RegistrarForm = ({ initial, submitLabel, onSave }: RegistrarFormProps) => {
  const [icon, setIcon] = useState<IconChange>(KEEP)
  const [iconError, setIconError] = useState<string | undefined>(undefined)
  const [preparing, setPreparing] = useState(false)
  /** Which choice of a file is still wanted: another choice, or "Remove icon", takes its place. */
  const wanted = useRef<symbol | null>(null)
  const [failure, setFailure] = useSaveFailure()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<RegistrarFormInput, unknown, RegistrarFormValues>({
    resolver: zodResolver(registrarSchema),
    defaultValues: { name: initial.name, websiteUrl: initial.websiteUrl }
  })

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''

    if (file === undefined) return

    const mine = Symbol()
    wanted.current = mine
    setPreparing(true)

    const prepared = await prepareIcon(file)

    if (wanted.current !== mine) return

    setPreparing(false)

    if ('problem' in prepared) {
      setIconError(prepared.problem)
      return
    }

    setIcon({ kind: 'replace', icon: prepared.icon })
    setIconError(undefined)
  }

  const remove = () => {
    wanted.current = null
    setPreparing(false)
    setIcon(REMOVE)
  }

  const submit = handleSubmit(async (values) => {
    setFailure(await onSave(values, icon))
  })

  const shown = shownIcon(icon, initial.iconDataUrl)

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4 rounded-box border border-line bg-surface p-6">
      <FormCorner>
        <IconButton asChild label="Cancel registrar form">
          <Link to="/registrars">
            <IconX />
          </Link>
        </IconButton>
      </FormCorner>
      <div className="flex flex-col gap-4">
        {failure === null ? null : <FormError message={failure} />}
        <TextField label="Name" autoComplete="off" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Website"
          type="url"
          autoComplete="off"
          hint="Optional. An address that starts with http:// or https://."
          error={errors.websiteUrl?.message}
          {...register('websiteUrl')}
        />
        <div className="flex flex-col gap-2">
          {shown === null ? null : (
            <div className="flex items-center gap-3">
              <img src={shown} alt="Icon preview" className="size-12 rounded-box border border-line object-contain" />
              <IconButton variant="danger" label="Remove icon" onClick={remove}>
                <IconTrash />
              </IconButton>
            </div>
          )}
          {icon.kind === 'remove' ? (
            <p role="status" className="text-sm">
              The icon will be removed when you save.
            </p>
          ) : null}
          <TextField
            label="Icon"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hint="Optional. PNG, JPEG or WebP, at most 128 KB. An image that is not square is cut to a square at its centre."
            error={iconError}
            onChange={(event) => void choose(event)}
          />
        </div>
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting || preparing} />
    </form>
  )
}

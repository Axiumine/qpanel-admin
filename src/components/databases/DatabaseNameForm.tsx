import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import type { DatabaseInstance, DatabaseNameFormInput, DatabaseNameFormValues } from '@/databases/schemas'
import { databaseNameHint, databaseNameSchema, newDatabaseInput } from '@/databases/schemas'
import { useSaveFailure } from '@/lib/useSaveFailure'

interface DatabaseNameFormProps {
  /** The database's instance: its engine and topology decide what a name is (a PostgreSQL identifier, a Redis index...). */
  instance: DatabaseInstance
  /**
   * What the form starts with: the database being renamed. None for a database that does not exist yet: the field starts empty, except on
   * a Redis Cluster, where it starts with the only name there is (`newDatabaseInput`).
   */
  initial?: DatabaseNameFormInput
  submitLabel: string
  /** Saves the name and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (name: string) => Promise<string | null>
  /** None where what holds the form has the cross that leaves it. */
  onCancel?: (() => void) | undefined
}

/** The form of an application database: its name, which is all it has, checked against its instance before the service is asked. */
export const DatabaseNameForm = ({ instance, initial, submitLabel, onSave, onCancel }: DatabaseNameFormProps) => {
  const [failure, setFailure] = useSaveFailure()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<DatabaseNameFormInput, unknown, DatabaseNameFormValues>({
    resolver: zodResolver(databaseNameSchema(instance)),
    defaultValues: initial ?? newDatabaseInput(instance)
  })

  const submit = handleSubmit(async ({ name }) => {
    setFailure(await onSave(name))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {onCancel === undefined ? null : (
        <FormCorner>
          <IconButton label="Cancel database form" onClick={onCancel}>
            <IconX />
          </IconButton>
        </FormCorner>
      )}
      <div className="flex max-w-xl flex-col gap-3">
        {failure === null ? null : <FormError message={failure} />}
        <TextField
          label="Database name"
          autoComplete="off"
          hint={databaseNameHint(instance)}
          error={errors.name?.message}
          {...register('name')}
        />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

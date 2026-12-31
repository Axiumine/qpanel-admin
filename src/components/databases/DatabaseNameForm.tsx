import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { TextField } from '@/components/ui/TextField'
import { databaseSentences } from '@/databases/messages'
import type { DatabaseInstance, DatabaseNameFormInput, DatabaseNameFormValues } from '@/databases/schemas'
import { databaseNameHint, databaseNameSchema, newDatabaseInput } from '@/databases/schemas'
import { ENGINE_WORDS } from '@/instances/words'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'

interface DatabaseNameFormProps {
  /** The database's instance: its engine and topology decide what a name is (a PostgreSQL identifier, a Redis index...). */
  instance: DatabaseInstance
  /**
   * What the form starts with: the database being renamed. None for a database that does not exist yet: the field starts empty, except on
   * a Redis Cluster, where it starts with the only name there is (`newDatabaseInput`).
   */
  initial?: DatabaseNameFormInput
  submitLabel: string
  /** Saves the name and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (name: string) => Promise<string | null>
  /** None where what holds the form has the cross that leaves it. */
  onCancel?: (() => void) | undefined
}

/**
 * The form of an application database (a Qdrant collection): its name, which is all it has, checked against its instance before the
 * service is asked.
 */
export const DatabaseNameForm = ({ instance, initial, submitLabel, onSave, onCancel }: DatabaseNameFormProps) => {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting }
  } = useForm<DatabaseNameFormInput, unknown, DatabaseNameFormValues>({
    resolver: zodResolver(databaseNameSchema(instance)),
    defaultValues: initial ?? newDatabaseInput(instance)
  })
  const words = ENGINE_WORDS[instance.engine]
  const report = useSaveFailure(
    takenField(databaseSentences(instance.engine).databaseNameTaken, (error) => {
      setError('name', error)
    })
  )

  const submit = handleSubmit(async ({ name }) => {
    report(await onSave(name))
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      {onCancel === undefined ? null : (
        <FormCorner>
          <IconButton label={`Cancel ${words.database} form`} onClick={onCancel}>
            <IconX />
          </IconButton>
        </FormCorner>
      )}
      <div className="field-grid">
        <TextField
          label={`${words.databaseLabel} name`}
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

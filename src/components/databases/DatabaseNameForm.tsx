import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/FormError'
import { TextField } from '@/components/ui/TextField'
import type { DatabaseNameFormInput, DatabaseNameFormValues } from '@/databases/schemas'
import { DATABASE_NAME_HINT, databaseNameSchema } from '@/databases/schemas'
import type { EngineName } from '@/instances/engines'

interface DatabaseNameFormProps {
  /** The engine of the database's instance: it decides what a name is (a PostgreSQL identifier, a Redis index...). */
  engine: EngineName
  /** What the form starts with: the database being renamed. None for a database that does not exist yet: the field starts empty. */
  initial?: DatabaseNameFormInput
  submitLabel: string
  /** Saves the name and answers why it could not (a sentence for the form to show), or `null` when it worked. */
  onSave: (name: string) => Promise<string | null>
  onCancel: () => void
}

/** The form of an application database: its name, which is all it has, checked against its engine before the service is asked. */
export const DatabaseNameForm = ({ engine, initial, submitLabel, onSave, onCancel }: DatabaseNameFormProps) => {
  const [failure, setFailure] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<DatabaseNameFormInput, unknown, DatabaseNameFormValues>({
    resolver: zodResolver(databaseNameSchema(engine)),
    defaultValues: initial ?? {}
  })

  const submit = handleSubmit(async ({ name }) => {
    setFailure(await onSave(name))
  })

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-3">
      {failure === null ? null : <FormError message={failure} />}
      <TextField
        label="Database name"
        autoComplete="off"
        hint={DATABASE_NAME_HINT[engine]}
        error={errors.name?.message}
        {...register('name')}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}

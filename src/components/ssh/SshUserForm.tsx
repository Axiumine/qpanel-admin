import type { SshAuthMethod } from '@gql/adminResource/graphql'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import type { WayProblems } from '@/components/ssh/LoginsEditor'
import { LoginsEditor } from '@/components/ssh/LoginsEditor'
import { RemovableSecret } from '@/components/ssh/RemovableSecret'
import { FormCorner, SaveButton } from '@/components/ui/FormButtons'
import { IconButton } from '@/components/ui/IconButton'
import { IconX } from '@/components/ui/icons'
import { PasswordField } from '@/components/ui/PasswordField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { takenField, useSaveFailure } from '@/lib/useSaveFailure'
import type { WayDraft } from '@/ssh/logins'
import { loginsProblem } from '@/ssh/logins'
import { SSH_USER_NAME_TAKEN } from '@/ssh/messages'
import type { SshUserFormInput, SshUserFormValues } from '@/ssh/schemas'
import { secretVariables, sshUserSchema, sshWaySchema } from '@/ssh/schemas'

/** One way to log in as it is saved: the saved way it is (none for a new one), its steps, its note, and a secret only when it changes. */
export interface SshWaySaveValues {
  readonly id?: string
  readonly methods: SshAuthMethod[]
  readonly notes: string | null
  readonly password?: string | null
  readonly otp?: string | null
}

/** What the form hands over to save. */
export interface SshUserSaveValues {
  readonly username: string
  readonly shell: string | null
  readonly notes: string | null
  /** The account's password, only when it changes. */
  readonly password?: string | null
  readonly logins: SshWaySaveValues[]
}

interface SshUserFormProps {
  /** What the form starts with: the user being edited, or an empty one. */
  initial: SshUserFormInput
  /** Whether an account password is stored: only then is there one to remove. */
  hasPassword?: boolean
  /** The ways the user logs in, with what each stores. Never a secret. */
  initialWays: readonly WayDraft[]
  submitLabel: string
  /** Saves the user and answers why it could not (a sentence for a toast), or `null` when it worked. */
  onSave: (values: SshUserSaveValues) => Promise<string | null>
  onCancel: () => void
}

/** What is typed in each way, read by the schema: the values to save, or why each field cannot be saved. */
const readWays = (ways: readonly WayDraft[]) => {
  const values: SshWaySaveValues[] = []
  const problems = new Map<number, WayProblems>()

  for (const way of ways) {
    const read = sshWaySchema.safeParse(way)

    if (!read.success) {
      problems.set(
        way.key,
        Object.fromEntries(read.error.issues.map((issue) => [issue.path.join(), issue.message])) as WayProblems
      )
      continue
    }

    values.push({
      ...(way.id === null ? {} : { id: way.id }),
      methods: [...way.steps],
      notes: read.data.notes,
      ...secretVariables('password', read.data.password, way.removingPassword),
      ...secretVariables('otp', read.data.otp, way.removingOtp)
    })
  }

  return { values, problems }
}

/**
 * The form of an SSH user, for a new one and for an existing one: the name, the account's password, shell and notes, each optional, and the
 * ways to log in, each with its own password, one-time code secret and note.
 *
 * ⚠️ **The secrets are write-only.** A field starts empty and is never filled from the service: empty means "no change", a typed value
 * replaces the stored one, and the remove button removes it. After each attempt the fields are emptied.
 */
export const SshUserForm = ({ initial, hasPassword = false, initialWays, submitLabel, onSave, onCancel }: SshUserFormProps) => {
  const [ways, setWays] = useState(initialWays)
  const [removingPassword, setRemovingPassword] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [problems, setProblems] = useState<ReadonlyMap<number, WayProblems>>(new Map())

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors, isSubmitting }
  } = useForm<SshUserFormInput, unknown, SshUserFormValues>({
    resolver: zodResolver(sshUserSchema),
    defaultValues: initial
  })
  const report = useSaveFailure(
    takenField(SSH_USER_NAME_TAKEN, (error) => {
      setError('username', error)
    })
  )

  const submit = handleSubmit(async ({ username, password, shell, notes }) => {
    const refused = loginsProblem(ways.map((way) => way.steps))
    const read = readWays(ways)

    setProblem(refused)
    setProblems(read.problems)

    if (refused !== null || read.problems.size > 0) return

    const refusal = await onSave({
      username,
      shell,
      notes,
      ...secretVariables('password', password, removingPassword),
      logins: read.values
    })

    resetField('password')
    setWays((typed) => typed.map((way) => ({ ...way, password: '', otp: '' })))
    report(refusal)
  })

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3">
      <FormCorner>
        <IconButton label="Cancel SSH user form" tooltip="Cancel" onClick={onCancel}>
          <IconX />
        </IconButton>
      </FormCorner>
      <div className="field-grid">
        <TextField label="Username" autoComplete="off" error={errors.username?.message} {...register('username')} />
        <RemovableSecret
          noun="account password"
          stored={hasPassword}
          removing={removingPassword}
          onRemoving={setRemovingPassword}
        >
          {(remove) => (
            <PasswordField
              label="Password"
              subject="account password"
              stored
              hint={
                hasPassword
                  ? 'A password is stored. Leave this empty to keep it, or type a new one.'
                  : "Optional: the account's own password. It is stored encrypted and can be revealed later."
              }
              error={errors.password?.message}
              beside={remove}
              {...register('password')}
            />
          )}
        </RemovableSecret>
        <TextField
          label="Shell"
          placeholder="/bin/bash, /bin/sh"
          autoComplete="off"
          error={errors.shell?.message}
          {...register('shell')}
        />
        <TextareaField label="Notes" error={errors.notes?.message} {...register('notes')} />
        <LoginsEditor
          ways={ways}
          problem={problem}
          problems={problems}
          onChange={(next) => {
            setProblem(null)
            // A removed way takes its problems with it: a way added later may be given its key.
            setProblems((found) => new Map([...found].filter(([key]) => next.some((way) => way.key === key))))
            setWays(next)
          }}
        />
      </div>
      <SaveButton label={submitLabel} disabled={isSubmitting} />
    </form>
  )
}

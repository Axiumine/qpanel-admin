import { isSshUsername } from '@axiumine/qpanel-common/catalogues/ssh'
import { z } from 'zod'

import { PASSWORD_MAX_BYTES } from '@/accounts/schemas'
import { NOTE_BODY_MAX } from '@/clients/schemas'
import { blankToNull, optionalText } from '@/lib/optional'
import type { SshServer } from '@/ssh/outputs'
import { SECRET_TOO_LONG, USERNAME_MESSAGE } from '@/ssh/schemas'

/**
 * The form of a system user, rule for rule what the resource service reads (its `src/modules/systemUser/input.mts`). The rule of a user
 * name is an SSH user's (qpanel-common's `isSshUsername`), which every account name of a server passes.
 *
 * ⚠️ A rule here is a courtesy: the service checks all of it again, and its answer is `BAD_USER_INPUT`.
 */
export type SystemUser = SshServer['systemUsers'][number]

export const SYSTEM_SHELL_MAX = 255
export const SHELL_MESSAGE = 'One line with no control character.'

// A path or a name on one line: no control character. A blank one passes, and is no shell.
const SHELL = /^\P{Cc}*$/u

const fitsASecret = (text: string) => new TextEncoder().encode(text).length <= PASSWORD_MAX_BYTES

export const systemUserSchema = z.object({
  username: z.string().trim().refine(isSshUsername, USERNAME_MESSAGE),
  /** Kept exactly as typed, and empty means "no change". */
  password: z.string().refine(fitsASecret, SECRET_TOO_LONG),
  shell: z
    .string()
    .trim()
    .max(SYSTEM_SHELL_MAX, `Use at most ${String(SYSTEM_SHELL_MAX)} characters.`)
    .refine((text) => SHELL.test(text), SHELL_MESSAGE)
    .transform(blankToNull),
  notes: optionalText(NOTE_BODY_MAX)
})

export type SystemUserFormInput = z.input<typeof systemUserSchema>
export type SystemUserFormValues = z.output<typeof systemUserSchema>

/** The form of a user who does not exist yet. */
export const EMPTY_SYSTEM_USER: SystemUserFormInput = { username: '', password: '', shell: '', notes: '' }

/** What a saved user puts in the form's fields. ⚠️ Never the password: no operation answers one. */
export const systemUserToFormInput = (user: SystemUser): SystemUserFormInput => ({
  ...EMPTY_SYSTEM_USER,
  username: user.username,
  shell: user.shell ?? '',
  notes: user.notes ?? ''
})

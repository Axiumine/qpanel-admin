import type { SshAuthMethod } from '@gql/adminResource/graphql'
import type { SshAuthMethod as CatalogueMethod, SshLoginProblem } from '@thedoctorweb_agency/qpanel-common/catalogues/ssh'
import {
  checkSshLogins,
  SSH_AUTH_METHOD_LABELS,
  SSH_LOGIN_MAX_ALTERNATIVES,
  SSH_LOGIN_MAX_STEPS
} from '@thedoctorweb_agency/qpanel-common/catalogues/ssh'

/**
 * A user's ways to log in, as the form edits them and the page says them: a list of alternatives, any one of which is enough, each a
 * list of methods the server asks one after the other (`ssh`'s `AuthenticationMethods`).
 */
export type Logins = readonly (readonly SshAuthMethod[])[]

/** What the library calls each method of the service. */
export const CATALOGUE_METHOD: Readonly<Record<SshAuthMethod, CatalogueMethod>> = {
  PUBLICKEY: 'publickey',
  PASSWORD: 'password',
  KEYBOARD_INTERACTIVE: 'keyboard-interactive'
}

export const METHODS: readonly SshAuthMethod[] = ['PUBLICKEY', 'PASSWORD', 'KEYBOARD_INTERACTIVE']

export const methodLabel = (method: SshAuthMethod): string => SSH_AUTH_METHOD_LABELS[CATALOGUE_METHOD[method]]

/** What a new user starts with: a public key alone. */
export const DEFAULT_LOGINS: Logins = [['PUBLICKEY']]

/** One way to log in, in words, its steps in order, as one sentence: only the first begins with a capital. */
export const describeLogin = (steps: readonly SshAuthMethod[]): string =>
  steps.map((method, index) => (index === 0 ? methodLabel(method) : methodLabel(method).toLowerCase())).join(', then ')

/** A password or a one-time prompt is asked once in a way to log in; two public keys are two different keys. */
export const canAddStep = (steps: readonly SshAuthMethod[], method: SshAuthMethod): boolean =>
  steps.length < SSH_LOGIN_MAX_STEPS && (method === 'PUBLICKEY' || !steps.includes(method))

export const canAddLogin = (logins: Logins): boolean => logins.length < SSH_LOGIN_MAX_ALTERNATIVES

const replaceAt = (logins: Logins, way: number, steps: readonly SshAuthMethod[]): Logins =>
  logins.map((current, index) => (index === way ? steps : current))

/** A new way to log in, with no step yet. */
export const addLogin = (logins: Logins): Logins => [...logins, []]

export const removeLogin = (logins: Logins, way: number): Logins => logins.filter((_, index) => index !== way)

/** `method` asked after the steps the way has. */
export const addStep = (logins: Logins, way: number, method: SshAuthMethod): Logins =>
  replaceAt(logins, way, [...logins[way]!, method])

export const removeStep = (logins: Logins, way: number, step: number): Logins =>
  replaceAt(
    logins,
    way,
    logins[way]!.filter((_, index) => index !== step)
  )

/** The step changes place with the one before it. */
export const moveStepUp = (logins: Logins, way: number, step: number): Logins => {
  const steps = [...logins[way]!]

  steps.splice(step - 1, 2, steps[step]!, steps[step - 1]!)

  return replaceAt(logins, way, steps)
}

const PROBLEM: Readonly<Record<SshLoginProblem, string>> = {
  noAlternative: 'Add at least one way to log in.',
  tooManyAlternatives: `At most ${String(SSH_LOGIN_MAX_ALTERNATIVES)} ways to log in.`,
  emptyAlternative: 'Every way to log in needs at least one step.',
  tooManySteps: `At most ${String(SSH_LOGIN_MAX_STEPS)} steps in one way to log in.`,
  repeatedMethod: 'A password or a one-time code is asked once in one way to log in.',
  repeatedAlternative: 'Two ways to log in are the same.'
}

/** What is wrong with the ways to log in, in one sentence, or `null`. */
export const loginsProblem = (logins: Logins): string | null => {
  const problem = checkSshLogins(logins.map((steps) => steps.map((method) => CATALOGUE_METHOD[method])))

  return problem === null ? null : PROBLEM[problem]
}

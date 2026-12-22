import type { SshAuthMethod as CatalogueMethod, SshLoginProblem } from '@axiumine/qpanel-common/catalogues/ssh'
import {
  checkSshLogins,
  SSH_AUTH_METHOD_LABELS,
  SSH_LOGIN_MAX_ALTERNATIVES,
  SSH_LOGIN_MAX_STEPS
} from '@axiumine/qpanel-common/catalogues/ssh'
import type { SshAuthMethod } from '@gql/adminResource/graphql'

/** The steps of one way to log in: methods the server asks one after the other (`ssh`'s `AuthenticationMethods`). */
export type Steps = readonly SshAuthMethod[]

/** A user's ways to log in, as the library checks them: a list of alternatives, any one of which is enough. */
export type Logins = readonly Steps[]

/**
 * One way to log in as the form edits it: its steps, what it stores and what has been typed for it. The password, the one-time code
 * secret and the note are the way's own.
 */
export interface WayDraft {
  /** Names the way among those of the form, saved or not: it stays when another is removed. */
  readonly key: number
  /** The saved way this is, or `null` for a new one. */
  readonly id: string | null
  readonly steps: Steps
  /** ⚠️ A secret field starts empty and is never filled from the service: empty means "no change". */
  readonly password: string
  readonly otp: string
  readonly notes: string
  /** Whether each secret is stored: only then is there one to remove. */
  readonly hasPassword: boolean
  readonly hasOtp: boolean
  readonly removingPassword: boolean
  readonly removingOtp: boolean
}

/** A way that is not saved, with these steps and nothing else. */
export const newWay = (key: number, steps: Steps): WayDraft => ({
  key,
  id: null,
  steps,
  password: '',
  otp: '',
  notes: '',
  hasPassword: false,
  hasOtp: false,
  removingPassword: false,
  removingOtp: false
})

/** What the library calls each method of the service. */
export const CATALOGUE_METHOD: Readonly<Record<SshAuthMethod, CatalogueMethod>> = {
  PUBLICKEY: 'publickey',
  PASSWORD: 'password',
  KEYBOARD_INTERACTIVE: 'keyboard-interactive',
  GSSAPI_WITH_MIC: 'gssapi-with-mic',
  HOSTBASED: 'hostbased'
}

export const METHODS: readonly SshAuthMethod[] = [
  'PUBLICKEY',
  'PASSWORD',
  'KEYBOARD_INTERACTIVE',
  'GSSAPI_WITH_MIC',
  'HOSTBASED'
]

export const methodLabel = (method: SshAuthMethod): string => SSH_AUTH_METHOD_LABELS[CATALOGUE_METHOD[method]]

/** What a new user starts with: one way, a public key alone. */
export const newUserWays = (): readonly WayDraft[] => [newWay(1, ['PUBLICKEY'])]

/** A method as it reads after the first step: in lower case, unless its label begins with a name (Kerberos). */
const laterStep = (method: SshAuthMethod) =>
  method === 'GSSAPI_WITH_MIC' ? methodLabel(method) : methodLabel(method).toLowerCase()

/** One way to log in, in words, its steps in order, as one sentence. */
export const describeLogin = (steps: Steps): string =>
  steps.map((method, index) => (index === 0 ? methodLabel(method) : laterStep(method))).join(', then ')

/** Each method is asked once in a way to log in, but a public key: two public keys are two different keys. */
export const canAddStep = (steps: Steps, method: SshAuthMethod): boolean =>
  steps.length < SSH_LOGIN_MAX_STEPS && (method === 'PUBLICKEY' || !steps.includes(method))

export const canAddWay = (ways: readonly WayDraft[]): boolean => ways.length < SSH_LOGIN_MAX_ALTERNATIVES

/** A new way to log in, with no step yet, under a key no way of the form has. */
export const addWay = (ways: readonly WayDraft[]): readonly WayDraft[] => [
  ...ways,
  newWay(Math.max(0, ...ways.map((way) => way.key)) + 1, [])
]

export const removeWay = (ways: readonly WayDraft[], key: number): readonly WayDraft[] => ways.filter((way) => way.key !== key)

/** The way of that key, with `change` made to it. */
export const changeWay = (ways: readonly WayDraft[], key: number, change: Partial<WayDraft>): readonly WayDraft[] =>
  ways.map((way) => (way.key === key ? { ...way, ...change } : way))

/** `method` asked after the steps there are. */
export const addStep = (steps: Steps, method: SshAuthMethod): Steps => [...steps, method]

export const removeStep = (steps: Steps, step: number): Steps => steps.filter((_, index) => index !== step)

/** The step changes place with the one before it. */
export const moveStepUp = (steps: Steps, step: number): Steps => {
  const moved = [...steps]

  moved.splice(step - 1, 2, moved[step]!, moved[step - 1]!)

  return moved
}

const PROBLEM: Readonly<Record<SshLoginProblem, string>> = {
  noAlternative: 'Add at least one way to log in.',
  tooManyAlternatives: `At most ${String(SSH_LOGIN_MAX_ALTERNATIVES)} ways to log in.`,
  emptyAlternative: 'Every way to log in needs at least one step.',
  tooManySteps: `At most ${String(SSH_LOGIN_MAX_STEPS)} steps in one way to log in.`,
  repeatedMethod: 'Only a public key can be asked for twice in one way to log in.',
  repeatedAlternative: 'Two ways to log in are the same.'
}

/** What is wrong with the ways to log in, in one sentence, or `null`. */
export const loginsProblem = (logins: Logins): string | null => {
  const problem = checkSshLogins(logins.map((steps) => steps.map((method) => CATALOGUE_METHOD[method])))

  return problem === null ? null : PROBLEM[problem]
}

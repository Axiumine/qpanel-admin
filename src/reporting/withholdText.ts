import type { ErrorEvent, Exception, StackFrame } from '@sentry/react'

/*
 * What an error report is made of (parent docs, ADR-028): the class of the failure and where it happened, and no text. A stored
 * password inside a library's message has no name and no shape a scrubber could know, so nothing is scrubbed: the event that leaves
 * is built again from the fields listed here, and whatever the SDK or a library put anywhere else (the message, the page address,
 * the request, breadcrumbs, the user, extra data) is not copied.
 */

/** The fields of an event that say which report it is and where the app runs. */
const EVENT_FIELDS = ['event_id', 'timestamp', 'platform', 'level', 'environment'] as const

/** The fields of a stack frame that name a place in a file. The file itself is rewritten by `pageless`. */
const FRAME_FIELDS = ['function', 'lineno', 'colno', 'in_app'] as const

/** How the error was caught: the SDK's own word for it, and whether the app had handled it. */
const MECHANISM_FIELDS = ['type', 'handled'] as const

/** A class name as code spells one. An error's name is a string like any other, and one that is not a name is not sent. */
const CLASS_NAME = /^[A-Za-z_$][\w$.]{0,99}$/u

/** The named fields of `source` that it has, and nothing else of it. */
const pick = <Source extends object, Field extends keyof Source>(
  source: Source,
  fields: readonly Field[]
): Pick<Source, Field> =>
  Object.fromEntries(fields.filter((field) => field in source).map((field) => [field, source[field]])) as Pick<Source, Field>

/** An address without its query and fragment, which is where a page puts a token (`/confirm-email?token=…`). */
const pageless = (address: string): string => address.replace(/[?#].*/su, '')

/**
 * The frames that are places in this app's code. The SDK reads a stack line by line, and the first lines of a stack are the
 * error's message: a line of it that looks like a frame becomes one, words of the message and all. So a frame stays only when its
 * file is served by this origin and no message of the report names it. A browser extension's script, a `data:` address and
 * `<anonymous>` are not the app's files.
 */
const framesOf = (frames: readonly StackFrame[], texts: readonly string[]): StackFrame[] => {
  const ownFiles = `${window.location.origin}/`

  return frames.flatMap(({ filename, ...frame }) =>
    filename?.startsWith(ownFiles) && !texts.some((text) => text.includes(filename))
      ? [{ ...pick(frame, FRAME_FIELDS), filename: pageless(filename) }]
      : []
  )
}

/** One error of the report (the one that failed, or one of its causes): its class, how it was caught and its frames. */
const exceptionOf = ({ type, mechanism, stacktrace }: Exception, texts: readonly string[]): Exception => ({
  type: type?.match(CLASS_NAME)?.[0] ?? 'Error',
  ...(mechanism && { mechanism: pick(mechanism, MECHANISM_FIELDS) }),
  ...(stacktrace?.frames && { stacktrace: { frames: framesOf(stacktrace.frames, texts) } })
})

/**
 * The SDK's `beforeSend`: the event that is sent in place of the one the SDK built. `null`, which sends nothing, for an event that
 * reports no error.
 */
export const withholdText = (event: ErrorEvent): ErrorEvent | null => {
  const values = event.exception?.values

  if (!values) return null

  const texts = values.map(({ value }) => String(value))

  return {
    ...pick(event, EVENT_FIELDS),
    type: undefined,
    exception: { values: values.map((exception) => exceptionOf(exception, texts)) }
  }
}

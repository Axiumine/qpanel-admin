import { z } from 'zod'

/** What a form field says when it is left blank: no value, which the services read as `null`. */
export const blankToNull = (text: string): string | null => (text === '' ? null : text)

/** A check that a blank text passes: the field is optional, and the check is for the text that is there. */
export const isBlankOr = (test: (text: string) => boolean) => (text: string) => text === '' || test(text)

/** An optional text of at most `max` characters, trimmed, a blank one as `null`. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${String(max)} characters.`)
    .transform(blankToNull)

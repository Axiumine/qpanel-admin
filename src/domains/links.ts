/**
 * The addresses of a service, rule for rule what the resource service reads (its `src/modules/service/input.mts`): where it is opened
 * is a web address with no user name and no password; its repository is an `http`, `https` or `ssh` address, or `git@host:path`, with no
 * password.
 */
export const SERVICE_ADDRESS_MAX = 2048

// No `@` before the path, so no user name and no password. No white space, and no backslash there, which a URL parser would read as
// a slash.
const SERVICE_URL = /^https?:\/\/[^/?#@\\\s]+(?:[/?#]\S*)?$/iu

// A user name may stand before the `@`, which a colon and a password may not follow.
const REPOSITORY_URL = /^(?:https?|ssh):\/\/(?:[^/?#@:\\\s]+@)?[^/?#@\\\s]+(?:[/?#]\S*)?$/iu

/** The short form `git` itself takes for a repository reached over SSH. */
const REPOSITORY_SHORT = /^git@[^/:@\\\s]+:\S+$/u

export const isServiceUrl = (text: string): boolean => SERVICE_URL.test(text) && URL.canParse(text)

export const isRepositoryUrl = (text: string): boolean =>
  REPOSITORY_SHORT.test(text) || (REPOSITORY_URL.test(text) && URL.canParse(text))

import { checkRoles, ROLE_CATALOGUES } from '@thedoctorweb_agency/qpanel-common/catalogues/roles'

import type { EngineName } from '@/instances/engines'

/** The most roles an account has, and the longest one (the service's `DB_ACCOUNT_ROLES_MAX` and `DB_ACCOUNT_ROLE_MAX`). */
export const ROLES_MAX = 100
export const ROLE_MAX = 500

/**
 * The catalogue each engine is looked up by in `@thedoctorweb_agency/qpanel-common/catalogues/roles` (browser-safe, ADR-010): the
 * library names its engines in lower case, the service's enum is in upper case.
 */
const CATALOGUE_KEY = {
  MONGODB: 'mongodb',
  REDIS: 'redis',
  POSTGRES: 'postgres',
  MYSQL: 'mysql'
} as const satisfies Record<EngineName, keyof typeof ROLE_CATALOGUES>

/** What the form offers for an engine: its role catalogue (for Redis, examples of an ACL rule, which is free text). */
export const catalogueOf = (engine: EngineName): readonly string[] => ROLE_CATALOGUES[CATALOGUE_KEY[engine]]

/** The entries of `roles` the engine's catalogue does not know, in order. They are allowed, and the page warns about each. */
export const unknownRolesOf = (engine: EngineName, roles: readonly string[]): readonly string[] =>
  checkRoles(CATALOGUE_KEY[engine], roles).unknown

/** What adding a role did: the list as it is now, and why it did not change when it did not. */
export interface RoleAddition {
  readonly roles: readonly string[]
  readonly error: string | null
}

/**
 * Adds the typed role, trimmed, at the end. A blank text, a text over 500 characters, a role the list already has and a hundred and
 * first role are refused with a sentence and leave the list as it was.
 */
export const addRole = (roles: readonly string[], text: string): RoleAddition => {
  const role = text.trim()

  if (role === '') return { roles, error: 'Enter a role.' }

  if (role.length > ROLE_MAX) return { roles, error: `A role is at most ${String(ROLE_MAX)} characters.` }

  if (roles.includes(role)) return { roles, error: 'This role is already listed.' }

  if (roles.length >= ROLES_MAX) return { roles, error: `An account has at most ${String(ROLES_MAX)} roles.` }

  return { roles: [...roles, role], error: null }
}

/** The list without the entry at this position. */
export const removeRole = (roles: readonly string[], index: number): readonly string[] =>
  roles.filter((_role, position) => position !== index)

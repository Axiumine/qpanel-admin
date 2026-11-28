import { describe, expect, it } from 'vitest'

import { addRole, catalogueOf, removeRole, ROLE_MAX, ROLES_MAX, unknownRolesOf } from '@/accounts/roles'
import { ENGINES } from '@/instances/engines'

describe('catalogueOf', () => {
  it.each(ENGINES)('lists roles for %s', (engine) => {
    expect(catalogueOf(engine).length).toBeGreaterThan(0)
  })

  it('reads the catalogue of the engine named, not of another', () => {
    expect(catalogueOf('MONGODB')).toContain('readWrite')
    expect(catalogueOf('MONGODB')).not.toContain('SELECT')
    expect(catalogueOf('MYSQL')).toContain('SELECT')
    expect(catalogueOf('POSTGRES')).toContain('pg_read_all_data')
    expect(catalogueOf('REDIS')).toEqual(['on ~app:* +@all -@dangerous'])
  })
})

describe('unknownRolesOf', () => {
  it('is empty when every role is in the catalogue of the engine', () => {
    expect(unknownRolesOf('MONGODB', ['readWrite', 'dbAdmin'])).toEqual([])
    expect(unknownRolesOf('MONGODB', [])).toEqual([])
  })

  it('lists the roles the catalogue does not know, in order', () => {
    expect(unknownRolesOf('MONGODB', ['zeta', 'readWrite', 'alpha'])).toEqual(['zeta', 'alpha'])
  })

  it('judges by the engine: a MySQL privilege is unknown to MongoDB', () => {
    expect(unknownRolesOf('MYSQL', ['SELECT'])).toEqual([])
    expect(unknownRolesOf('MONGODB', ['SELECT'])).toEqual(['SELECT'])
    expect(unknownRolesOf('POSTGRES', ['readWrite'])).toEqual(['readWrite'])
    expect(unknownRolesOf('POSTGRES', ['pg_monitor', 'LOGIN'])).toEqual([])
  })

  it('knows a MongoDB role on a named database', () => {
    expect(unknownRolesOf('MONGODB', ['readWrite@app', 'nothing@app'])).toEqual(['nothing@app'])
  })

  it('reads a Redis ACL rule as known when it is one line, and anything else as unknown', () => {
    expect(unknownRolesOf('REDIS', ['on ~app:* +@read', 'readWrite'])).toEqual([])
    expect(unknownRolesOf('REDIS', ['   ', 'on\n~app:*'])).toEqual(['   ', 'on\n~app:*'])
  })
})

describe('addRole', () => {
  it('adds the role trimmed, at the end', () => {
    expect(addRole(['a'], '  b  ')).toEqual({ roles: ['a', 'b'], error: null })
    expect(addRole([], 'a')).toEqual({ roles: ['a'], error: null })
  })

  it('refuses a blank text and leaves the list as it was', () => {
    const roles = ['a']

    expect(addRole(roles, '')).toEqual({ roles, error: 'Enter a role.' })
    expect(addRole(roles, '   ').roles).toBe(roles)
    expect(addRole(roles, '   ').error).toBe('Enter a role.')
  })

  it('takes a role of 500 characters, counted after the trim, and refuses 501', () => {
    expect(addRole([], ` ${'r'.repeat(ROLE_MAX)} `).error).toBeNull()
    expect(addRole([], 'r'.repeat(ROLE_MAX + 1))).toEqual({ roles: [], error: 'A role is at most 500 characters.' })
  })

  it('refuses a role the list has, compared after the trim', () => {
    expect(addRole(['a', 'b'], ' b ')).toEqual({ roles: ['a', 'b'], error: 'This role is already listed.' })
  })

  it('treats a role that differs in case as another one', () => {
    expect(addRole(['a'], 'A')).toEqual({ roles: ['a', 'A'], error: null })
  })

  it('takes the hundredth role and refuses the hundred and first', () => {
    const ninetyNine = Array.from({ length: ROLES_MAX - 1 }, (_, index) => `r${String(index)}`)
    const hundred = [...ninetyNine, 'last']

    expect(addRole(ninetyNine, 'last')).toEqual({ roles: hundred, error: null })
    expect(addRole(hundred, 'one more')).toEqual({ roles: hundred, error: 'An account has at most 100 roles.' })
  })

  it('does not change the list it is given', () => {
    const roles = ['a']

    addRole(roles, 'b')

    expect(roles).toEqual(['a'])
  })

  it('judges a blank before a length, a length before a duplicate and a duplicate before the cap', () => {
    const full = Array.from({ length: ROLES_MAX }, (_, index) => `r${String(index)}`)
    const long = 'l'.repeat(ROLE_MAX + 1)

    expect(addRole(full, '').error).toBe('Enter a role.')
    expect(addRole([...full, long], long).error).toBe('A role is at most 500 characters.')
    expect(addRole(full, 'r0').error).toBe('This role is already listed.')
    expect(addRole(full, 'new').error).toBe('An account has at most 100 roles.')
  })
})

describe('removeRole', () => {
  it('drops the entry at the position and keeps the order of the others', () => {
    expect(removeRole(['a', 'b', 'c'], 1)).toEqual(['a', 'c'])
    expect(removeRole(['a', 'b', 'c'], 0)).toEqual(['b', 'c'])
    expect(removeRole(['a', 'b', 'c'], 2)).toEqual(['a', 'b'])
  })

  it('drops one entry of two that are alike, the one at the position', () => {
    expect(removeRole(['a', 'x', 'a'], 2)).toEqual(['a', 'x'])
  })

  it('leaves the list alone when the position is none of its own', () => {
    expect(removeRole(['a'], 5)).toEqual(['a'])
    expect(removeRole(['a'], -1)).toEqual(['a'])
  })
})

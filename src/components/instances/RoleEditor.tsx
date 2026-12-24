import { useState } from 'react'

import { addRole, catalogueOf, removeRole, unknownRolesOf } from '@/accounts/roles'
import { RoleChips } from '@/components/instances/RoleChips'
import { FieldRowAction } from '@/components/ui/FieldRowAction'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import type { EngineName } from '@/instances/engines'

interface RoleEditorProps {
  engine: EngineName
  roles: readonly string[]
  onChange: (roles: readonly string[]) => void
}

/**
 * The roles of an account: what is listed, a picker of the engine's catalogue (`@axiumine/qpanel-common`), and a field for a
 * free entry. A catalogue is advice and never a gate: a free entry is allowed and shows a warning. The entries are what the engine
 * reads (MongoDB `role` or `role@db`, PostgreSQL attributes and memberships, MySQL privileges, a Redis ACL rule).
 */
export const RoleEditor = ({ engine, roles, onChange }: RoleEditorProps) => {
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | undefined>(undefined)

  /** Adds `text`, and answers whether it went in. */
  const add = (text: string): boolean => {
    const addition = addRole(roles, text)

    setError(addition.error ?? undefined)

    if (addition.error !== null) return false

    onChange(addition.roles)
    return true
  }

  /** Adds what is typed in the free field, which is emptied when it went in. */
  const addDraft = () => {
    if (add(draft)) setDraft('')
  }

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-sm font-medium">Roles</legend>
      {roles.length === 0 ? (
        <p className="text-sm text-ink-muted">No roles.</p>
      ) : (
        <RoleChips
          label="Roles of this account"
          roles={roles}
          unknown={unknownRolesOf(engine, roles)}
          onRemove={(index) => {
            setError(undefined)
            onChange(removeRole(roles, index))
          }}
        />
      )}
      <div className="field-grid">
        <SelectField
          label="Add a role from the catalogue"
          value=""
          onChange={(event) => {
            add(event.target.value)
          }}
        >
          <option value="">Choose a role</option>
          {catalogueOf(engine)
            .filter((role) => !roles.includes(role))
            .map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
        </SelectField>
        <div className="flex items-start gap-2">
          <TextField
            label="Add another role"
            autoComplete="off"
            value={draft}
            error={error}
            onChange={(event) => {
              setDraft(event.target.value)
            }}
            // Enter adds the role: in a form it would otherwise save the whole account with the role still unlisted.
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return

              event.preventDefault()
              addDraft()
            }}
          />
          <FieldRowAction>
            <IconButton label="Add role" onClick={addDraft}>
              <IconPlus />
            </IconButton>
          </FieldRowAction>
        </div>
      </div>
    </fieldset>
  )
}

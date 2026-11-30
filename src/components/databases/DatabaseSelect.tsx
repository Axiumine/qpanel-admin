import { SelectField } from '@/components/ui/SelectField'
import { NEW_DATABASE, NO_DATABASE } from '@/databases/choice'

interface DatabaseSelectProps {
  /** The databases of the instance chosen. */
  databases: readonly { readonly id: string; readonly name: string }[]
  /** The id of the database chosen, `NEW_DATABASE` or `NO_DATABASE`. */
  value: string
  onChange: (value: string) => void
}

/** The database a new user goes on: one of the instance's, or a new one. */
export const DatabaseSelect = ({ databases, value, onChange }: DatabaseSelectProps) => (
  <SelectField
    label="Database"
    value={value}
    onChange={(event) => {
      onChange(event.target.value)
    }}
  >
    <option value={NO_DATABASE}>Choose a database</option>
    {databases.map((database) => (
      <option key={database.id} value={database.id}>
        {database.name}
      </option>
    ))}
    <option value={NEW_DATABASE}>New database</option>
  </SelectField>
)

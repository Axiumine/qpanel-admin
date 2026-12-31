import { SelectField } from '@/components/ui/SelectField'
import { NEW_DATABASE, NO_DATABASE } from '@/databases/choice'
import type { EngineName } from '@/instances/engines'
import { ENGINE_WORDS } from '@/instances/words'

interface DatabaseSelectProps {
  /** The engine of the instance chosen: a Qdrant database is a collection. */
  engine: EngineName
  /** The databases of the instance chosen. */
  databases: readonly { readonly id: string; readonly name: string }[]
  /** The id of the database chosen, `NEW_DATABASE` or `NO_DATABASE`. */
  value: string
  onChange: (value: string) => void
}

/** The database a new user goes on: one of the instance's, or a new one. */
export const DatabaseSelect = ({ engine, databases, value, onChange }: DatabaseSelectProps) => {
  const words = ENGINE_WORDS[engine]

  return (
    <SelectField
      label={words.databaseLabel}
      value={value}
      onChange={(event) => {
        onChange(event.target.value)
      }}
    >
      <option value={NO_DATABASE}>{`Choose a ${words.database}`}</option>
      {databases.map((database) => (
        <option key={database.id} value={database.id}>
          {database.name}
        </option>
      ))}
      <option value={NEW_DATABASE}>{`New ${words.database}`}</option>
    </SelectField>
  )
}

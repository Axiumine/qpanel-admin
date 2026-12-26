import { ContentError } from '@/components/ui/ErrorToast'
import { SelectField } from '@/components/ui/SelectField'
import { moreThanListed } from '@/domains/options'
import { INSTANCES_LOAD_UNAVAILABLE } from '@/instances/messages'
import { useInstanceOptions } from '@/instances/options'

interface InstancePickerProps {
  /** The id of the instance chosen, or `''` for none. */
  value: string
  onChange: (id: string) => void
}

/** The instances to choose from (at most the first 100, and it says so), or why they could not be listed. */
export const InstancePicker = ({ value, onChange }: InstancePickerProps) => {
  const { page, failed } = useInstanceOptions()

  if (failed) return <ContentError message={INSTANCES_LOAD_UNAVAILABLE} />

  return (
    <SelectField
      label="Instance"
      hint={page === undefined ? undefined : moreThanListed(page)}
      value={value}
      onChange={(event) => {
        onChange(event.target.value)
      }}
    >
      <option value="">Choose an instance</option>
      {page?.options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </SelectField>
  )
}

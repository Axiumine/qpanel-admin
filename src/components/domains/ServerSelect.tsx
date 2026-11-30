import { FormError } from '@/components/ui/FormError'
import { Loading } from '@/components/ui/Loading'
import type { SelectFieldProps } from '@/components/ui/SelectField'
import { SelectField } from '@/components/ui/SelectField'
import type { Option } from '@/domains/options'
import { moreThanListed, withCurrent } from '@/domains/options'
import { SERVER_OPTIONS_UNAVAILABLE } from '@/servers/messages'
import { useServerOptions } from '@/servers/options'

interface ServerSelectProps extends Omit<SelectFieldProps, 'label' | 'hint' | 'children'> {
  /** The server a saved service is on: offered even when it is not among the first 100. */
  saved?: Option | undefined
}

/**
 * The server a service runs on, to be spread with react-hook-form's `register(...)`. The select is drawn once the servers are there,
 * because react-hook-form sets a `<select>` on its saved value when it is drawn, and needs the option in place then. Until it is, and
 * when the servers cannot be listed, the form keeps the value it started with.
 */
export const ServerSelect = ({ saved, ...select }: ServerSelectProps) => {
  const { page, failed } = useServerOptions()

  if (failed) return <FormError message={SERVER_OPTIONS_UNAVAILABLE} />
  if (page === undefined) return <Loading label="Loading the servers…" />

  return (
    <SelectField label="Server" hint={moreThanListed(page)} {...select}>
      <option value="">No server</option>
      {withCurrent(page, saved).map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </SelectField>
  )
}

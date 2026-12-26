import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { ContentError } from '@/components/ui/ErrorToast'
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
 * because react-hook-form sets a `<select>` on its saved value when it is drawn, and needs the option in place then. Until it is, when
 * the servers cannot be listed and when there is none to choose, the form keeps the value it started with, and what stands in the
 * select's place also says why the field was refused. With no server, it says where one is added.
 */
export const ServerSelect = ({ saved, ...select }: ServerSelectProps) => {
  const { page, failed } = useServerOptions()

  const instead = (content: ReactNode) => (
    <div className="flex flex-col gap-1" data-invalid={select.error === undefined ? undefined : ''}>
      {content}
      {select.error === undefined ? null : (
        <p role="alert" className="text-xs text-danger">
          {select.error}
        </p>
      )}
    </div>
  )

  if (failed) return instead(<ContentError message={SERVER_OPTIONS_UNAVAILABLE} />)
  if (page === undefined) return instead(<Loading label="Loading the servers…" />)

  const options = withCurrent(page, saved)

  if (options.length === 0) {
    return instead(
      <p className="text-sm">
        No servers yet.{' '}
        <Link to="/datacenters" className="text-brand underline">
          {"Add one on a datacenter's page."}
        </Link>
      </p>
    )
  }

  return (
    <SelectField label="Server" hint={moreThanListed(page)} {...select}>
      <option value="">No server</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </SelectField>
  )
}

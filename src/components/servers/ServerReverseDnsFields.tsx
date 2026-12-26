import type { Control } from 'react-hook-form'
import { useController, useWatch } from 'react-hook-form'

import { TextField } from '@/components/ui/TextField'
import { normalizeDomainName } from '@/domains/dns'
import { publicAddresses, reverseDnsRefused, type ServerFormInput, type ServerFormValues } from '@/servers/schemas'

interface ServerReverseDnsFieldsProps {
  control: Control<ServerFormInput, unknown, ServerFormValues>
}

/**
 * The part of the server form about the reverse DNS: an optional name for each public address typed above. The names are one
 * field, keyed by address, as an address has dots, which a field name reads as nesting.
 */
export const ServerReverseDnsFields = ({ control }: ServerReverseDnsFieldsProps) => {
  const [publicIpv4, publicIpv6] = useWatch({ control, name: ['publicIpv4', 'publicIpv6'] })
  const { field, fieldState } = useController({ control, name: 'reverseDns' })

  /** Once the save was refused for a name, each one that is not a host name says so under its own field. */
  const refused = (address: string): string | undefined => {
    const typed = (field.value[address] ?? '').trim()

    return fieldState.error === undefined || typed === '' || normalizeDomainName(typed) !== null
      ? undefined
      : reverseDnsRefused(address)
  }

  return (
    <>
      {publicAddresses(publicIpv4, publicIpv6).map((address) => (
        <TextField
          key={address}
          label={`Reverse DNS of ${address}`}
          placeholder="Optional, such as web1.example.com"
          autoComplete="off"
          error={refused(address)}
          value={field.value[address] ?? ''}
          onChange={(event) => {
            field.onChange({ ...field.value, [address]: event.target.value })
          }}
          onBlur={field.onBlur}
        />
      ))}
    </>
  )
}

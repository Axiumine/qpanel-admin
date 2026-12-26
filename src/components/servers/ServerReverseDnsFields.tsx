import type { Control } from 'react-hook-form'
import { useController, useWatch } from 'react-hook-form'

import { TextField } from '@/components/ui/TextField'
import { publicAddresses, type ServerFormInput, type ServerFormValues } from '@/servers/schemas'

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

  return (
    <>
      {publicAddresses(publicIpv4, publicIpv6).map((address) => (
        <TextField
          key={address}
          label={`Reverse DNS of ${address}`}
          placeholder="Optional, such as web1.example.com"
          autoComplete="off"
          value={field.value[address] ?? ''}
          onChange={(event) => {
            field.onChange({ ...field.value, [address]: event.target.value })
          }}
          onBlur={field.onBlur}
        />
      ))}
      {fieldState.error === undefined ? null : (
        <p role="alert" className="col-span-full text-xs text-danger">
          {fieldState.error.message}
        </p>
      )}
    </>
  )
}

import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form'
import { useFieldArray } from 'react-hook-form'

import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { IconPlus, IconTrash } from '@/components/ui/icons'
import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { NETWORK_SPEEDS_MBPS, SERVER_NETWORK_CARDS_MAX, speedText } from '@/servers/hardware'
import type { ServerFormInput, ServerFormValues } from '@/servers/schemas'

interface ServerNetworkCardFieldsProps {
  control: Control<ServerFormInput, unknown, ServerFormValues>
  register: UseFormRegister<ServerFormInput>
  errors: FieldErrors<ServerFormInput>
}

/** The part of the server form about its network cards: a row for each, with its ports, their speed and its model. */
export const ServerNetworkCardFields = ({ control, register, errors }: ServerNetworkCardFieldsProps) => {
  const cards = useFieldArray({ control, name: 'networkCards' })

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium">Network cards</legend>
      {cards.fields.map((card, index) => {
        const number = String(index + 1)

        return (
          <div key={card.id} className="flex flex-wrap items-start gap-2">
            <TextField
              label={`Network card ${number} ports`}
              inputMode="numeric"
              autoComplete="off"
              error={errors.networkCards?.[index]?.ports?.message}
              {...register(`networkCards.${index}.ports`)}
            />
            <SelectField label={`Network card ${number} port speed`} {...register(`networkCards.${index}.speedMbps`)}>
              {NETWORK_SPEEDS_MBPS.map((speed) => (
                <option key={speed} value={speed}>
                  {speedText(Number(speed))}
                </option>
              ))}
            </SelectField>
            <TextField
              label={`Network card ${number} model`}
              autoComplete="off"
              error={errors.networkCards?.[index]?.model?.message}
              {...register(`networkCards.${index}.model`)}
            />
            <div className="pt-6">
              <IconButton
                variant="danger"
                label={`Remove network card ${number}`}
                onClick={() => {
                  cards.remove(index)
                }}
              >
                <IconTrash />
              </IconButton>
            </div>
          </div>
        )
      })}
      {cards.fields.length >= SERVER_NETWORK_CARDS_MAX ? null : (
        <div>
          <Button
            type="button"
            onClick={() => {
              cards.append({ ports: '1', speedMbps: '1000', model: '' })
            }}
          >
            <IconPlus />
            Add network card
          </Button>
        </div>
      )}
    </fieldset>
  )
}

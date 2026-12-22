import type { UseFormRegisterReturn } from 'react-hook-form'

import { SelectField } from '@/components/ui/SelectField'
import { TextField } from '@/components/ui/TextField'
import { FREQUENCY_LABEL, INVOICE_FREQUENCIES } from '@/domains/frequency'
import { priceHint } from '@/domains/schemas'

type BillingName = 'price' | 'invoiceFrequency' | 'paymentTermsDays'

/**
 * Each field comes registered by the form (`register('price')`), not registered here: a refused send focuses the first refused field in
 * the order of registration, and a child registers after all of its form.
 */
type BillingFieldsProps = Record<BillingName, UseFormRegisterReturn> & {
  errors: Partial<Record<BillingName, { message?: string | undefined }>>
}

/** What something is billed, in the form of a domain and of a service: the price, how often it is invoiced, the days to pay it. */
export const BillingFields = ({ price, invoiceFrequency, paymentTermsDays, errors }: BillingFieldsProps) => (
  <>
    <TextField
      label="Price (EUR)"
      autoComplete="off"
      inputMode="decimal"
      hint={priceHint()}
      error={errors.price?.message}
      {...price}
    />
    <SelectField label="Invoiced" error={errors.invoiceFrequency?.message} {...invoiceFrequency}>
      {INVOICE_FREQUENCIES.map((frequency) => (
        <option key={frequency} value={frequency}>
          {FREQUENCY_LABEL[frequency]}
        </option>
      ))}
    </SelectField>
    <TextField
      label="Days to pay"
      autoComplete="off"
      inputMode="numeric"
      hint="0 to 365 days from the invoice."
      error={errors.paymentTermsDays?.message}
      {...paymentTermsDays}
    />
  </>
)

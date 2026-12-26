import type { Currency, DiskTechnology } from '@gql/adminResource/graphql'
import { z } from 'zod'

import { centsToEuros, eurosToCents, formatMoney } from '@/domains/money'
import { isCalendarDate, wholeNumberBetween } from '@/domains/schemas'
import { dayOf, formatNumber } from '@/lib/format'

/** The technologies of a disk, in the order a picker offers them, and their words. */
export const DISK_TECHNOLOGIES = ['HDD', 'SATA', 'NVME'] as const satisfies readonly DiskTechnology[]

export const DISK_TECHNOLOGY_LABEL: Readonly<Record<DiskTechnology, string>> = { HDD: 'HDD', SATA: 'SATA', NVME: 'NVMe' }

/** The currencies of a monthly price, in the order a picker offers them: the first is the default. */
export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'] as const satisfies readonly Currency[]

/** How many months a renewal can cover, as the service takes them (its `SERVER_RENEWAL_MONTHS`). */
export const RENEWAL_MONTHS = ['1', '2', '4', '6', '12', '24', '36', '48'] as const

export const renewalText = (months: number): string => (months === 1 ? 'Every month' : `Every ${String(months)} months`)

/** The most disks of one server, as the service holds it (its `SERVER_DISKS_MAX`). */
export const SERVER_DISKS_MAX = 64

/** The most GPU models of one server, and the most GPUs of one model, as the service holds them. */
export const SERVER_GPU_MODELS_MAX = 16
export const SERVER_GPU_QUANTITY_MAX = 64

const GPU_MODEL_MESSAGE = 'Choose a GPU model.'
const GPU_TWICE_MESSAGE = 'This model is already listed: change its quantity instead.'
const GPU_QUANTITY_MESSAGE = `Enter a whole number from 1 to ${String(SERVER_GPU_QUANTITY_MAX)}.`

/** The most a count or a size can be: GraphQL's `Int` is 32 bits. */
const AMOUNT_MAX = 2_147_483_647

const AMOUNT_MESSAGE = 'Enter a whole number, 1 or more.'

/** A count or a size as typed: a whole number of at least 1. Anything else says why on the field. */
const amountOf = (text: string, context: z.RefinementCtx): number => {
  const amount = wholeNumberBetween(text, 1, AMOUNT_MAX)

  if (amount === null) {
    context.addIssue(AMOUNT_MESSAGE)
    return z.NEVER
  }

  return amount
}

/** An amount that may be left blank, which is `null`. */
const optionalAmount = z
  .string()
  .trim()
  .transform((text, context) => (text === '' ? null : amountOf(text, context)))

/** How many GPUs of a model, as typed: 1 to `SERVER_GPU_QUANTITY_MAX`. */
const gpuQuantityField = z
  .string()
  .trim()
  .transform((text, context) => {
    const quantity = wholeNumberBetween(text, 1, SERVER_GPU_QUANTITY_MAX)

    if (quantity === null) {
      context.addIssue(GPU_QUANTITY_MESSAGE)
      return z.NEVER
    }

    return quantity
  })

/** The GPUs listed: each row names a model and how many of it, and no model has two rows. */
const gpusField = z
  .array(z.object({ idGpu: z.string().min(1, GPU_MODEL_MESSAGE), quantity: gpuQuantityField }))
  .superRefine((gpus, context) => {
    gpus.forEach(({ idGpu }, index) => {
      if (gpus.findIndex((other) => other.idGpu === idGpu) < index) {
        context.addIssue({ code: 'custom', message: GPU_TWICE_MESSAGE, path: [index, 'idGpu'] })
      }
    })
  })

/** A price of a month as typed, kept in cents of its currency; blank for none. */
const monthlyPriceField = z.string().transform((text, context) => {
  if (text.trim() === '') return null

  const cents = eurosToCents(text)

  if (cents === null) {
    context.addIssue(`Enter the price as a number, such as ${centsToEuros(1250)}.`)
    return z.NEVER
  }

  return cents
})

/** The day a server renews, as a date field holds it; blank for none. */
const renewalDateField = z.string().transform((date, context) => {
  if (date === '') return null

  if (!isCalendarDate(date)) {
    context.addIssue('Enter a real date, YYYY-MM-DD.')
    return z.NEVER
  }

  return date
})

/** The fields of the server form about the machine and its cost, every one optional; a disk or a GPU that is listed is filled in. */
export const hardwareShape = {
  cpuCount: optionalAmount,
  ramGb: optionalAmount,
  disks: z.array(z.object({ sizeGb: z.string().trim().transform(amountOf), technology: z.enum(DISK_TECHNOLOGIES) })),
  gpus: gpusField,
  monthlyPrice: monthlyPriceField,
  monthlyPriceCurrency: z.enum(CURRENCIES),
  renewalMonths: z.enum(['', ...RENEWAL_MONTHS]).transform((text) => (text === '' ? null : Number(text))),
  renewalDate: renewalDateField,
  idIsoImage: z.string().transform((id) => (id === '' ? null : id))
}

export interface HardwareFormInput {
  cpuCount: string
  ramGb: string
  disks: { sizeGb: string; technology: DiskTechnology }[]
  gpus: { idGpu: string; quantity: string }[]
  monthlyPrice: string
  monthlyPriceCurrency: Currency
  renewalMonths: '' | (typeof RENEWAL_MONTHS)[number]
  renewalDate: string
  idIsoImage: string
}

export const EMPTY_HARDWARE: HardwareFormInput = {
  cpuCount: '',
  ramGb: '',
  disks: [],
  gpus: [],
  monthlyPrice: '',
  monthlyPriceCurrency: 'EUR',
  renewalMonths: '',
  renewalDate: '',
  idIsoImage: ''
}

/** The hardware of a server as the service answers it. */
export interface Hardware {
  readonly cpuCount?: number | null
  readonly ramGb?: number | null
  readonly disks: readonly { readonly sizeGb: number; readonly technology: DiskTechnology }[]
  readonly gpus: readonly { readonly idGpu: string; readonly name: string; readonly quantity: number }[]
  readonly monthlyPriceCents?: number | null
  readonly monthlyPriceCurrency: Currency
  readonly renewalMonths?: number | null
  readonly renewalDate?: string | null
  /** Worked out by the service from the two above, so only an answer that is read carries it. */
  readonly nextRenewalOn?: string | null
  readonly isoImage?: { readonly id: string; readonly name: string; readonly imageDataUrl?: string | null } | null
}

const textOf = (amount: number | null | undefined): string => (amount == null ? '' : String(amount))

/** What a saved server puts in the form. */
export const hardwareToFormInput = (server: Hardware): HardwareFormInput => ({
  cpuCount: textOf(server.cpuCount),
  ramGb: textOf(server.ramGb),
  disks: server.disks.map(({ sizeGb, technology }) => ({ sizeGb: String(sizeGb), technology })),
  gpus: server.gpus.map(({ idGpu, quantity }) => ({ idGpu, quantity: String(quantity) })),
  monthlyPrice: server.monthlyPriceCents == null ? '' : centsToEuros(server.monthlyPriceCents),
  monthlyPriceCurrency: server.monthlyPriceCurrency,
  // The service answers one of them: its own check and the database's hold it to the list.
  renewalMonths: textOf(server.renewalMonths) as HardwareFormInput['renewalMonths'],
  renewalDate: server.renewalDate ?? '',
  idIsoImage: server.isoImage?.id ?? ''
})

/** One disk as a person reads it: its size and its technology. */
export const diskText = ({ sizeGb, technology }: Hardware['disks'][number]): string =>
  `${formatNumber(sizeGb)} GB ${DISK_TECHNOLOGY_LABEL[technology]}`

/** The hardware as a person reads it, a line for each item that is known. */
export const hardwareLines = (server: Hardware): [string, string][] => {
  const lines: [string, string][] = []

  if (server.cpuCount != null) lines.push(['CPUs', formatNumber(server.cpuCount)])
  if (server.ramGb != null) lines.push(['RAM', `${formatNumber(server.ramGb)} GB`])
  if (server.disks.length > 0) lines.push(['Disks', server.disks.map(diskText).join(', ')])
  if (server.gpus.length > 0)
    lines.push([
      'GPUs',
      server.gpus.map(({ name, quantity }) => (quantity > 1 ? `${name} × ${formatNumber(quantity)}` : name)).join(', ')
    ])
  if (server.monthlyPriceCents != null)
    lines.push(['Monthly price', formatMoney(server.monthlyPriceCents, server.monthlyPriceCurrency)])
  if (server.renewalMonths != null) lines.push(['Renewal', renewalText(server.renewalMonths)])
  if (server.renewalDate != null) lines.push(['Renewal date', dayOf(server.renewalDate)])
  if (server.nextRenewalOn != null) lines.push(['Next renewal', dayOf(server.nextRenewalOn)])

  return lines
}

import type { Currency, DiskTechnology, RaidKind, RaidLevel } from '@gql/adminResource/graphql'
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

/**
 * The most disks of one server that are in no RAID group, and the most its groups hold between them, as the service holds it
 * (its `SERVER_DISKS_MAX`).
 */
export const SERVER_DISKS_MAX = 64

/** The most RAID groups of one server, as the service holds it (its `SERVER_RAID_GROUPS_MAX`). */
export const SERVER_RAID_GROUPS_MAX = 16

/** Who runs a RAID group, in the order a picker offers them, and their words. */
export const RAID_KINDS = ['HARDWARE', 'SOFTWARE'] as const satisfies readonly RaidKind[]

export const RAID_KIND_LABEL: Readonly<Record<RaidKind, string>> = { HARDWARE: 'Hardware', SOFTWARE: 'Software' }

/** The RAID levels, in the order a picker offers them, and their words. */
export const RAID_LEVELS = [
  'RAID0',
  'RAID1',
  'RAID5',
  'RAID6',
  'RAID10',
  'RAID50',
  'RAID60'
] as const satisfies readonly RaidLevel[]

export const RAID_LEVEL_LABEL: Readonly<Record<RaidLevel, string>> = {
  RAID0: 'RAID 0',
  RAID1: 'RAID 1',
  RAID5: 'RAID 5',
  RAID6: 'RAID 6',
  RAID10: 'RAID 10',
  RAID50: 'RAID 50',
  RAID60: 'RAID 60'
}

/** The fewest disks a group of each level is made of, as the service holds it (its `RAID_MIN_DISKS`). */
export const RAID_MIN_DISKS: Readonly<Record<RaidLevel, number>> = {
  RAID0: 2,
  RAID1: 2,
  RAID5: 3,
  RAID6: 4,
  RAID10: 4,
  RAID50: 6,
  RAID60: 8
}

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

/** A day as a date field holds it; blank for none. */
export const optionalDayField = z.string().transform((date, context) => {
  if (date === '') return null

  if (!isCalendarDate(date)) {
    context.addIssue('Enter a real date, YYYY-MM-DD.')
    return z.NEVER
  }

  return date
})

/** A list of disks as typed; a disk that is listed is filled in. */
const diskList = z.array(z.object({ sizeGb: z.string().trim().transform(amountOf), technology: z.enum(DISK_TECHNOLOGIES) }))

/** A RAID group as typed. Too few disks for its level is said on the level. */
const raidGroup = z
  .object({ kind: z.enum(RAID_KINDS), level: z.enum(RAID_LEVELS), disks: diskList })
  .superRefine(({ level, disks }, context) => {
    const least = RAID_MIN_DISKS[level]

    if (disks.length < least)
      context.addIssue({
        code: 'custom',
        path: ['level'],
        message: `${RAID_LEVEL_LABEL[level]} takes at least ${String(least)} disks.`
      })
  })

/** The fields of the server form about the machine and its cost, every one optional; a disk or a GPU that is listed is filled in. */
export const hardwareShape = {
  cpuCount: optionalAmount,
  ramGb: optionalAmount,
  disks: diskList,
  raidGroups: z.array(raidGroup),
  gpus: gpusField,
  monthlyPrice: monthlyPriceField,
  monthlyPriceCurrency: z.enum(CURRENCIES),
  renewalMonths: z.enum(['', ...RENEWAL_MONTHS]).transform((text) => (text === '' ? null : Number(text))),
  renewalDate: optionalDayField,
  idIsoImage: z.string().transform((id) => (id === '' ? null : id))
}

export interface DiskFormInput {
  sizeGb: string
  technology: DiskTechnology
}

export interface HardwareFormInput {
  cpuCount: string
  ramGb: string
  disks: DiskFormInput[]
  raidGroups: { kind: RaidKind; level: RaidLevel; disks: DiskFormInput[] }[]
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
  raidGroups: [],
  gpus: [],
  monthlyPrice: '',
  monthlyPriceCurrency: 'EUR',
  renewalMonths: '',
  renewalDate: '',
  idIsoImage: ''
}

/** A disk as the service answers it. */
interface Disk {
  readonly sizeGb: number
  readonly technology: DiskTechnology
}

/** The hardware of a server as the service answers it. */
export interface Hardware {
  readonly cpuCount?: number | null
  readonly ramGb?: number | null
  readonly disks: readonly Disk[]
  readonly raidGroups: readonly { readonly kind: RaidKind; readonly level: RaidLevel; readonly disks: readonly Disk[] }[]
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

const diskInputs = (disks: readonly Disk[]): DiskFormInput[] =>
  disks.map(({ sizeGb, technology }) => ({ sizeGb: String(sizeGb), technology }))

/** What a saved server puts in the form. */
export const hardwareToFormInput = (server: Hardware): HardwareFormInput => ({
  cpuCount: textOf(server.cpuCount),
  ramGb: textOf(server.ramGb),
  disks: diskInputs(server.disks),
  raidGroups: server.raidGroups.map(({ kind, level, disks }) => ({ kind, level, disks: diskInputs(disks) })),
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

/** Every disk of a server: those in no RAID group, then those of each group. */
export const allDisks = ({ disks, raidGroups }: Pick<Hardware, 'disks' | 'raidGroups'>): Hardware['disks'] => [
  ...disks,
  ...raidGroups.flatMap((group) => group.disks)
]

/** The disks of a list on one line. */
const disksText = (disks: Hardware['disks']): string => disks.map(diskText).join(', ')

/** A label and what it is, as a person reads them. */
type Line = [label: string, value: string]

/** The machine itself, a line for each item that is known. */
const machineLines = (server: Hardware): Line[] => {
  const lines: Line[] = []

  if (server.cpuCount != null) lines.push(['CPUs', formatNumber(server.cpuCount)])
  if (server.ramGb != null) lines.push(['RAM', `${formatNumber(server.ramGb)} GB`])
  if (server.disks.length > 0) lines.push(['Disks', disksText(server.disks)])
  for (const [index, { kind, level, disks }] of server.raidGroups.entries())
    lines.push([`RAID group ${String(index + 1)}`, `${RAID_KIND_LABEL[kind]} ${RAID_LEVEL_LABEL[level]}: ${disksText(disks)}`])
  if (server.gpus.length > 0)
    lines.push([
      'GPUs',
      server.gpus.map(({ name, quantity }) => (quantity > 1 ? `${name} × ${formatNumber(quantity)}` : name)).join(', ')
    ])

  return lines
}

/** What the machine costs and when it renews. A monthly price says by itself that it renews every month. */
const costLines = (server: Hardware): Line[] => {
  const lines: Line[] = []
  const priced = server.monthlyPriceCents != null

  if (server.monthlyPriceCents != null)
    lines.push(['Monthly price', formatMoney(server.monthlyPriceCents, server.monthlyPriceCurrency)])
  if (server.renewalMonths != null && !(priced && server.renewalMonths === 1))
    lines.push(['Renewal', renewalText(server.renewalMonths)])
  if (server.renewalDate != null) lines.push(['Renewal date', dayOf(server.renewalDate)])
  if (server.nextRenewalOn != null) lines.push(['Next renewal', dayOf(server.nextRenewalOn)])

  return lines
}

/** The hardware as a person reads it: the machine, then its cost. */
export const hardwareLines = (server: Hardware): { machine: Line[]; cost: Line[] } => ({
  machine: machineLines(server),
  cost: costLines(server)
})

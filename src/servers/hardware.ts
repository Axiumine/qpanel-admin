import type { CpuKind, Currency, DiskTechnology, RaidKind, RaidLevel } from '@gql/adminResource/graphql'
import { z } from 'zod'

import { centsToEuros, eurosToCents, formatMoney } from '@/domains/money'
import { isCalendarDate, wholeNumberBetween } from '@/domains/schemas'
import { dayOf, formatNumber } from '@/lib/format'

/** The technologies of a disk, in the order a picker offers them, and their words. */
export const DISK_TECHNOLOGIES = ['HDD', 'SATA', 'NVME'] as const satisfies readonly DiskTechnology[]

export const DISK_TECHNOLOGY_LABEL: Readonly<Record<DiskTechnology, string>> = { HDD: 'HDD', SATA: 'SATA', NVME: 'NVMe' }

/** The kinds of CPU, in the order a picker offers them, and their words. */
export const CPU_KINDS = ['VIRTUAL', 'PHYSICAL'] as const satisfies readonly CpuKind[]

export const CPU_KIND_LABEL: Readonly<Record<CpuKind, string>> = { VIRTUAL: 'Virtual', PHYSICAL: 'Physical' }

/** The PCIe generations an NVMe disk can say, as the service takes them (its `NVME_GEN_MAX`). */
export const NVME_GENS = ['1', '2', '3', '4', '5', '6', '7'] as const

/** The link speeds of a SATA disk a picker offers, in megabits a second. */
export const SATA_SPEEDS_MBPS = ['1500', '3000', '6000'] as const

/** The port speeds of a network card a picker offers, in megabits a second. */
export const NETWORK_SPEEDS_MBPS = [
  '100',
  '1000',
  '2500',
  '5000',
  '10000',
  '25000',
  '40000',
  '50000',
  '100000',
  '200000',
  '400000'
] as const

/** A speed in megabits a second as a person reads it: `100 Mbit/s`, `2.5 Gbit/s`. */
export const speedText = (mbps: number): string => (mbps < 1000 ? `${String(mbps)} Mbit/s` : `${String(mbps / 1000)} Gbit/s`)

/** The most characters of the model of a server, of its CPU, of a disk or of a network card, as the service holds it. */
export const HARDWARE_MODEL_MAX = 100

/** The most network cards of one server, and the most ports of one card, as the service holds them. */
export const SERVER_NETWORK_CARDS_MAX = 16
export const SERVER_NETWORK_PORTS_MAX = 128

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

/** A model name as typed, trimmed; blank for none. */
const modelField = z
  .string()
  .trim()
  .max(HARDWARE_MODEL_MAX, `The model is at most ${String(HARDWARE_MODEL_MAX)} characters.`)
  .transform((text) => (text === '' ? null : text))

/** How many ports of a network card, as typed: 1 to `SERVER_NETWORK_PORTS_MAX`. */
const portsField = z
  .string()
  .trim()
  .transform((text, context) => {
    const ports = wholeNumberBetween(text, 1, SERVER_NETWORK_PORTS_MAX)

    if (ports === null) {
      context.addIssue(`Enter a whole number from 1 to ${String(SERVER_NETWORK_PORTS_MAX)}.`)
      return z.NEVER
    }

    return ports
  })

const networkCardsField = z.array(z.object({ ports: portsField, speedMbps: z.string().transform(Number), model: modelField }))

/** The kind of CPU, which every server says. */
const cpuKindField = z.enum(['', ...CPU_KINDS]).transform((kind, context) => {
  if (kind === '') {
    context.addIssue('Choose virtual or physical.')
    return z.NEVER
  }

  return kind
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

/** A list of disks as typed; a disk that is listed is filled in. A generation is an NVMe disk's and a link speed a SATA one's. */
const diskList = z.array(
  z
    .object({
      sizeGb: z.string().trim().transform(amountOf),
      technology: z.enum(DISK_TECHNOLOGIES),
      model: modelField,
      nvmeGen: z.string(),
      sataSpeedMbps: z.string()
    })
    .transform(({ nvmeGen, sataSpeedMbps, ...disk }) => ({
      ...disk,
      nvmeGen: disk.technology === 'NVME' && nvmeGen !== '' ? Number(nvmeGen) : null,
      sataSpeedMbps: disk.technology === 'SATA' && sataSpeedMbps !== '' ? Number(sataSpeedMbps) : null
    }))
)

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

/** What a physical CPU says besides its model, and what is said of one left blank. */
const PHYSICAL_NEEDS = [
  ['cpuCount', 'Enter the number of CPU sockets.'],
  ['cpuCores', 'Enter the cores of each CPU.'],
  ['cpuThreads', 'Enter the threads of each CPU.']
] as const

/**
 * The counts of the CPU once its kind is known: a physical one has its sockets, cores and threads; a virtual one has no core or thread,
 * whatever was typed before the kind changed.
 */
export const cpuCounts = (
  {
    cpuKind,
    cpuCount,
    cpuCores,
    cpuThreads
  }: { cpuKind: CpuKind; cpuCount: number | null; cpuCores: string; cpuThreads: string },
  context: z.RefinementCtx
): { cpuCount: number | null; cpuCores: number | null; cpuThreads: number | null } => {
  if (cpuKind === 'VIRTUAL') return { cpuCount, cpuCores: null, cpuThreads: null }

  const typed = { cpuCount: cpuCount === null ? '' : String(cpuCount), cpuCores, cpuThreads }
  const counts = { cpuCount, cpuCores: null as number | null, cpuThreads: null as number | null }

  for (const [field, blank] of PHYSICAL_NEEDS) {
    const text = typed[field].trim()
    const amount = wholeNumberBetween(text, 1, AMOUNT_MAX)

    if (amount === null) context.addIssue({ code: 'custom', path: [field], message: text === '' ? blank : AMOUNT_MESSAGE })
    else counts[field] = amount
  }

  return counts
}

/** The fields of the server form about the machine and its cost: the kind of CPU is asked for, a disk, GPU or network card that is listed is filled in, and the rest is optional. */
export const hardwareShape = {
  model: modelField,
  cpuKind: cpuKindField,
  cpuModel: modelField,
  cpuCount: optionalAmount,
  cpuCores: z.string(),
  cpuThreads: z.string(),
  networkCards: networkCardsField,
  ramGb: optionalAmount,
  disks: diskList,
  raidGroups: z.array(raidGroup),
  gpus: gpusField,
  monthlyPrice: monthlyPriceField,
  monthlyPriceCurrency: z.enum(CURRENCIES),
  renewalMonths: z.enum(['', ...RENEWAL_MONTHS]).transform((text) => (text === '' ? null : Number(text))),
  idIsoImage: z.string().transform((id) => (id === '' ? null : id))
}

export interface DiskFormInput {
  sizeGb: string
  technology: DiskTechnology
  model: string
  nvmeGen: string
  sataSpeedMbps: string
}

/** A disk just added to a list. */
export const EMPTY_DISK: DiskFormInput = { sizeGb: '', technology: 'NVME', model: '', nvmeGen: '', sataSpeedMbps: '' }

export interface HardwareFormInput {
  model: string
  cpuKind: '' | CpuKind
  cpuModel: string
  cpuCount: string
  cpuCores: string
  cpuThreads: string
  networkCards: { ports: string; speedMbps: string; model: string }[]
  ramGb: string
  disks: DiskFormInput[]
  raidGroups: { kind: RaidKind; level: RaidLevel; disks: DiskFormInput[] }[]
  gpus: { idGpu: string; quantity: string }[]
  monthlyPrice: string
  monthlyPriceCurrency: Currency
  renewalMonths: '' | (typeof RENEWAL_MONTHS)[number]
  idIsoImage: string
}

export const EMPTY_HARDWARE: HardwareFormInput = {
  model: '',
  cpuKind: '',
  cpuModel: '',
  cpuCount: '',
  cpuCores: '',
  cpuThreads: '',
  networkCards: [],
  ramGb: '',
  disks: [],
  raidGroups: [],
  gpus: [],
  monthlyPrice: '',
  monthlyPriceCurrency: 'EUR',
  renewalMonths: '',
  idIsoImage: ''
}

/** A disk as the service answers it. */
interface Disk {
  readonly sizeGb: number
  readonly technology: DiskTechnology
  readonly model?: string | null
  readonly nvmeGen?: number | null
  readonly sataSpeedMbps?: number | null
}

/** A network card as the service answers it. */
interface NetworkCard {
  readonly ports: number
  readonly speedMbps: number
  readonly model?: string | null
}

/** The hardware of a server as the service answers it. */
export interface Hardware {
  readonly model?: string | null
  readonly cpuKind?: CpuKind | null
  readonly cpuModel?: string | null
  readonly cpuCount?: number | null
  readonly cpuCores?: number | null
  readonly cpuThreads?: number | null
  readonly networkCards: readonly NetworkCard[]
  readonly ramGb?: number | null
  readonly disks: readonly Disk[]
  readonly raidGroups: readonly { readonly kind: RaidKind; readonly level: RaidLevel; readonly disks: readonly Disk[] }[]
  readonly gpus: readonly { readonly idGpu: string; readonly name: string; readonly quantity: number }[]
  readonly monthlyPriceCents?: number | null
  readonly monthlyPriceCurrency: Currency
  readonly renewalMonths?: number | null
  /** Worked out by the service from the day of purchase and `renewalMonths`, so only an answer that is read carries it. */
  readonly nextRenewalOn?: string | null
  readonly isoImage?: { readonly id: string; readonly name: string; readonly imageDataUrl?: string | null } | null
}

const textOf = (amount: number | null | undefined): string => (amount == null ? '' : String(amount))

const diskInputs = (disks: readonly Disk[]): DiskFormInput[] =>
  disks.map(({ sizeGb, technology, model, nvmeGen, sataSpeedMbps }) => ({
    sizeGb: String(sizeGb),
    technology,
    model: model ?? '',
    nvmeGen: textOf(nvmeGen),
    sataSpeedMbps: textOf(sataSpeedMbps)
  }))

/** What a saved server puts in the form. */
export const hardwareToFormInput = (server: Hardware): HardwareFormInput => ({
  model: server.model ?? '',
  cpuKind: server.cpuKind ?? '',
  cpuModel: server.cpuModel ?? '',
  cpuCount: textOf(server.cpuCount),
  cpuCores: textOf(server.cpuCores),
  cpuThreads: textOf(server.cpuThreads),
  networkCards: server.networkCards.map(({ ports, speedMbps, model }) => ({
    ports: String(ports),
    speedMbps: String(speedMbps),
    model: model ?? ''
  })),
  ramGb: textOf(server.ramGb),
  disks: diskInputs(server.disks),
  raidGroups: server.raidGroups.map(({ kind, level, disks }) => ({ kind, level, disks: diskInputs(disks) })),
  gpus: server.gpus.map(({ idGpu, quantity }) => ({ idGpu, quantity: String(quantity) })),
  monthlyPrice: server.monthlyPriceCents == null ? '' : centsToEuros(server.monthlyPriceCents),
  monthlyPriceCurrency: server.monthlyPriceCurrency,
  // The service answers one of them: its own check and the database's hold it to the list.
  renewalMonths: textOf(server.renewalMonths) as HardwareFormInput['renewalMonths'],
  idIsoImage: server.isoImage?.id ?? ''
})

/** A model after what it is the model of, when it is known. */
const withModel = (text: string, model: string | null | undefined): string => (model ? `${text} (${model})` : text)

/** One disk as a person reads it: its size, its technology, its generation or link speed and its model. */
export const diskText = ({ sizeGb, technology, model, nvmeGen, sataSpeedMbps }: Hardware['disks'][number]): string => {
  const parts = [`${formatNumber(sizeGb)} GB ${DISK_TECHNOLOGY_LABEL[technology]}`]

  if (nvmeGen != null) parts.push(`Gen ${String(nvmeGen)}`)
  if (sataSpeedMbps != null) parts.push(speedText(sataSpeedMbps))

  return withModel(parts.join(' '), model)
}

/** The CPUs on one line, `null` when nothing is known of them. */
const cpuText = ({ cpuKind, cpuModel, cpuCount, cpuCores, cpuThreads }: Hardware): string | null => {
  const count = cpuCount == null ? null : formatNumber(cpuCount)

  // A physical CPU has all three counts: the database holds it to that.
  if (cpuKind === 'PHYSICAL')
    return `Physical: ${String(count)} × ${cpuModel ?? 'CPU'}, ${String(cpuCores)} cores and ${String(cpuThreads)} threads each`
  if (cpuKind === 'VIRTUAL') return withModel(count === null ? 'Virtual' : `Virtual: ${count} vCPUs`, cpuModel)

  return count === null ? (cpuModel ?? null) : withModel(count, cpuModel)
}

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
  const cpus = cpuText(server)

  if (server.model) lines.push(['Model', server.model])
  if (cpus !== null) lines.push(['CPUs', cpus])
  if (server.ramGb != null) lines.push(['RAM', `${formatNumber(server.ramGb)} GB`])
  if (server.disks.length > 0) lines.push(['Disks', disksText(server.disks)])
  for (const [index, { kind, level, disks }] of server.raidGroups.entries())
    lines.push([`RAID group ${String(index + 1)}`, `${RAID_KIND_LABEL[kind]} ${RAID_LEVEL_LABEL[level]}: ${disksText(disks)}`])
  if (server.gpus.length > 0)
    lines.push([
      'GPUs',
      server.gpus.map(({ name, quantity }) => (quantity > 1 ? `${name} × ${formatNumber(quantity)}` : name)).join(', ')
    ])
  for (const [index, { ports, speedMbps, model }] of server.networkCards.entries())
    lines.push([`Network card ${String(index + 1)}`, withModel(`${String(ports)} × ${speedText(speedMbps)}`, model)])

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
  if (server.nextRenewalOn != null) lines.push(['Next renewal', dayOf(server.nextRenewalOn)])

  return lines
}

/** The hardware as a person reads it: the machine, then its cost. */
export const hardwareLines = (server: Hardware): { machine: Line[]; cost: Line[] } => ({
  machine: machineLines(server),
  cost: costLines(server)
})

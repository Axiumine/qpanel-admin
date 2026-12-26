import type { DiskTechnology } from '@gql/adminResource/graphql'
import { z } from 'zod'

import { centsToEuros, eurosToCents, formatEur } from '@/domains/money'
import { wholeNumberBetween } from '@/domains/schemas'
import { formatNumber } from '@/lib/format'

/** The technologies of a disk, in the order a picker offers them, and their words. */
export const DISK_TECHNOLOGIES = ['HDD', 'SATA', 'NVME'] as const satisfies readonly DiskTechnology[]

export const DISK_TECHNOLOGY_LABEL: Readonly<Record<DiskTechnology, string>> = { HDD: 'HDD', SATA: 'SATA', NVME: 'NVMe' }

/** How many months a renewal can cover, as the service takes them (its `SERVER_RENEWAL_MONTHS`). */
export const RENEWAL_MONTHS = ['1', '2', '4', '6', '12', '24', '36', '48'] as const

export const renewalText = (months: number): string => (months === 1 ? 'Every month' : `Every ${String(months)} months`)

/** The most disks of one server, as the service holds it (its `SERVER_DISKS_MAX`). */
export const SERVER_DISKS_MAX = 64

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

/** A price of a month typed in euro, kept in cents; blank for none. */
const monthlyPriceField = z.string().transform((text, context) => {
  if (text.trim() === '') return null

  const cents = eurosToCents(text)

  if (cents === null) {
    context.addIssue(`Enter the price in euro, such as ${centsToEuros(1250)}.`)
    return z.NEVER
  }

  return cents
})

/** The fields of the server form about the machine and its cost, every one optional; a disk that is listed is filled in. */
export const hardwareShape = {
  cpuCount: optionalAmount,
  ramGb: optionalAmount,
  disks: z.array(z.object({ sizeGb: z.string().trim().transform(amountOf), technology: z.enum(DISK_TECHNOLOGIES) })),
  monthlyPrice: monthlyPriceField,
  renewalMonths: z.enum(['', ...RENEWAL_MONTHS]).transform((text) => (text === '' ? null : Number(text))),
  idIsoImage: z.string().transform((id) => (id === '' ? null : id))
}

export interface HardwareFormInput {
  cpuCount: string
  ramGb: string
  disks: { sizeGb: string; technology: DiskTechnology }[]
  monthlyPrice: string
  renewalMonths: '' | (typeof RENEWAL_MONTHS)[number]
  idIsoImage: string
}

export const EMPTY_HARDWARE: HardwareFormInput = {
  cpuCount: '',
  ramGb: '',
  disks: [],
  monthlyPrice: '',
  renewalMonths: '',
  idIsoImage: ''
}

/** The hardware of a server as the service answers it. */
export interface Hardware {
  readonly cpuCount?: number | null
  readonly ramGb?: number | null
  readonly disks: readonly { readonly sizeGb: number; readonly technology: DiskTechnology }[]
  readonly monthlyPriceCents?: number | null
  readonly renewalMonths?: number | null
  readonly isoImage?: { readonly id: string; readonly name: string; readonly imageDataUrl?: string | null } | null
}

const textOf = (amount: number | null | undefined): string => (amount == null ? '' : String(amount))

/** What a saved server puts in the form. */
export const hardwareToFormInput = (server: Hardware): HardwareFormInput => ({
  cpuCount: textOf(server.cpuCount),
  ramGb: textOf(server.ramGb),
  disks: server.disks.map(({ sizeGb, technology }) => ({ sizeGb: String(sizeGb), technology })),
  monthlyPrice: server.monthlyPriceCents == null ? '' : centsToEuros(server.monthlyPriceCents),
  // The service answers one of them: its own check and the database's hold it to the list.
  renewalMonths: textOf(server.renewalMonths) as HardwareFormInput['renewalMonths'],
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
  if (server.monthlyPriceCents != null) lines.push(['Monthly price', formatEur(server.monthlyPriceCents)])
  if (server.renewalMonths != null) lines.push(['Renewal', renewalText(server.renewalMonths)])

  return lines
}

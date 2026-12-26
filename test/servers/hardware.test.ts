import { describe, expect, it } from 'vitest'

import { dayOf } from '@/lib/format'
import {
  CURRENCIES,
  DISK_TECHNOLOGIES,
  DISK_TECHNOLOGY_LABEL,
  EMPTY_HARDWARE,
  hardwareLines,
  hardwareToFormInput,
  RENEWAL_MONTHS,
  renewalText,
  SERVER_DISKS_MAX
} from '@/servers/hardware'
import { serverSchema } from '@/servers/schemas'

const WHOLE = 'Enter a whole number, 1 or more.'
const NO_ADDRESS_TYPED = { publicIpv4: '', publicIpv6: '', privateIpv4: '', privateIpv6: '', floatingIps: '' }
const NO_ADDRESS = { publicIpv4: [], publicIpv6: [], privateIpv4: [], privateIpv6: [], floatingIps: [] }

/** A form with a name, and `overrides` for what is said of the machine. */
const parse = (overrides: Record<string, unknown>) =>
  serverSchema.safeParse({ name: 'web', notes: '', ...NO_ADDRESS_TYPED, ...EMPTY_HARDWARE, ...overrides })
const issuesOf = (overrides: Record<string, unknown>) =>
  parse(overrides).error?.issues.map((issue) => [issue.path.join('.'), issue.message])

const SAVED = {
  cpuCount: 16,
  ramGb: 64,
  disks: [
    { sizeGb: 512, technology: 'NVME' },
    { sizeGb: 4000, technology: 'HDD' },
    { sizeGb: 960, technology: 'SATA' }
  ],
  monthlyPriceCents: 4950,
  monthlyPriceCurrency: 'EUR',
  renewalMonths: 12,
  renewalDate: '2026-01-31',
  isoImage: { id: 'iso-1', name: 'Debian 13' }
} as const

describe('the words of the hardware', () => {
  it('are the three technologies, the eight periods and 64 disks at most', () => {
    expect(DISK_TECHNOLOGIES).toEqual(['HDD', 'SATA', 'NVME'])
    expect(DISK_TECHNOLOGY_LABEL).toEqual({ HDD: 'HDD', SATA: 'SATA', NVME: 'NVMe' })
    expect(RENEWAL_MONTHS).toEqual(['1', '2', '4', '6', '12', '24', '36', '48'])
    expect(SERVER_DISKS_MAX).toBe(64)
    expect(renewalText(1)).toBe('Every month')
    expect(renewalText(2)).toBe('Every 2 months')
  })
})

describe('the hardware of the server form', () => {
  it('reads a blank as nothing, for every field', () => {
    expect(parse({ cpuCount: ' ', monthlyPrice: ' ' }).data).toEqual({
      ...NO_ADDRESS,
      name: 'web',
      notes: null,
      cpuCount: null,
      ramGb: null,
      disks: [],
      monthlyPriceCents: null,
      monthlyPriceCurrency: 'EUR',
      renewalMonths: null,
      renewalDate: null,
      idIsoImage: null
    })
  })

  it('reads what is typed: numbers, a price in cents, a period and an image', () => {
    expect(
      parse({
        cpuCount: ' 16 ',
        ramGb: '1',
        disks: [{ sizeGb: ' 512 ', technology: 'NVME' }],
        monthlyPrice: '49.50',
        renewalMonths: '48',
        renewalDate: '2028-02-29',
        idIsoImage: 'iso-1'
      }).data
    ).toMatchObject({
      cpuCount: 16,
      ramGb: 1,
      disks: [{ sizeGb: 512, technology: 'NVME' }],
      monthlyPriceCents: 4950,
      monthlyPriceCurrency: 'EUR',
      renewalMonths: 48,
      renewalDate: '2028-02-29',
      idIsoImage: 'iso-1'
    })
    expect(parse({ cpuCount: '2147483647' }).success).toBe(true)
  })

  it.each(['0', '-1', '1.5', 'four', '2147483648'])('refuses %s as a count or a size', (text) => {
    expect(issuesOf({ cpuCount: text })).toEqual([['cpuCount', WHOLE]])
    expect(issuesOf({ ramGb: text })).toEqual([['ramGb', WHOLE]])
    expect(issuesOf({ disks: [{ sizeGb: text, technology: 'HDD' }] })).toEqual([['disks.0.sizeGb', WHOLE]])
  })

  it('wants the size of a disk that is listed, a known technology and a known period', () => {
    expect(issuesOf({ disks: [{ sizeGb: '', technology: 'HDD' }] })).toEqual([['disks.0.sizeGb', WHOLE]])
    expect(parse({ disks: [{ sizeGb: '1', technology: 'SSD' }] }).success).toBe(false)
    expect(parse({ renewalMonths: '3' }).success).toBe(false)
  })

  it.each(['2027-02-29', '31/01/2027', 'soon'])('refuses %s as a renewal date', (renewalDate) => {
    expect(issuesOf({ renewalDate })).toEqual([['renewalDate', 'Enter a real date, YYYY-MM-DD.']])
  })

  it('says why a price is refused', () => {
    expect(issuesOf({ monthlyPrice: 'free' })).toEqual([['monthlyPrice', 'Enter the price as a number, such as 12.50.']])
  })
})

describe('hardwareToFormInput', () => {
  it('writes what is saved as the fields hold it', () => {
    expect(hardwareToFormInput(SAVED)).toEqual({
      cpuCount: '16',
      ramGb: '64',
      disks: [
        { sizeGb: '512', technology: 'NVME' },
        { sizeGb: '4000', technology: 'HDD' },
        { sizeGb: '960', technology: 'SATA' }
      ],
      monthlyPrice: '49.50',
      monthlyPriceCurrency: 'EUR',
      renewalMonths: '12',
      renewalDate: '2026-01-31',
      idIsoImage: 'iso-1'
    })
  })

  it('leaves blank what is not known', () => {
    expect(hardwareToFormInput({ disks: [], monthlyPriceCurrency: 'EUR' })).toEqual(EMPTY_HARDWARE)
    expect(
      hardwareToFormInput({
        cpuCount: null,
        ramGb: null,
        disks: [],
        monthlyPriceCents: null,
        monthlyPriceCurrency: 'EUR',
        renewalMonths: null,
        renewalDate: null,
        isoImage: null
      })
    ).toEqual(EMPTY_HARDWARE)
  })
})

describe('the currency of the price', () => {
  it('offers euro first, keeps what is chosen or saved, and writes the price in it', () => {
    expect(CURRENCIES).toEqual(['EUR', 'USD', 'GBP', 'CHF'])
    expect(parse({ monthlyPriceCurrency: 'CHF' }).data).toMatchObject({ monthlyPriceCurrency: 'CHF' })
    expect(parse({ monthlyPriceCurrency: 'JPY' }).success).toBe(false)
    expect(hardwareToFormInput({ disks: [], monthlyPriceCurrency: 'GBP' }).monthlyPriceCurrency).toBe('GBP')
    expect(hardwareLines({ disks: [], monthlyPriceCents: 1250, monthlyPriceCurrency: 'GBP' })).toEqual([
      ['Monthly price', '£12.50']
    ])
  })
})

describe('hardwareLines', () => {
  it('writes a line for each item that is known, the disks in their order', () => {
    expect(hardwareLines(SAVED)).toEqual([
      ['CPUs', '16'],
      ['RAM', '64 GB'],
      ['Disks', '512 GB NVMe, 4,000 GB HDD, 960 GB SATA'],
      ['Monthly price', '€49.50'],
      ['Renewal', 'Every 12 months'],
      ['Renewal date', dayOf('2026-01-31')]
    ])
  })

  it('writes a price of nothing, and nothing when nothing is known', () => {
    expect(hardwareLines({ disks: [], monthlyPriceCents: 0, monthlyPriceCurrency: 'EUR' })).toEqual([['Monthly price', '€0.00']])
    expect(hardwareLines({ disks: [], monthlyPriceCurrency: 'EUR' })).toEqual([])
    expect(
      hardwareLines({
        cpuCount: null,
        ramGb: null,
        disks: [],
        monthlyPriceCents: null,
        monthlyPriceCurrency: 'EUR',
        renewalMonths: null
      })
    ).toEqual([])
  })

  it('writes the next renewal after the day it is counted from', () => {
    expect(
      hardwareLines({ disks: [], monthlyPriceCurrency: 'EUR', renewalDate: '2026-01-31', nextRenewalOn: '2026-12-31' })
    ).toEqual([
      ['Renewal date', dayOf('2026-01-31')],
      ['Next renewal', dayOf('2026-12-31')]
    ])
  })
})

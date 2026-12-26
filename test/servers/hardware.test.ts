import { describe, expect, it } from 'vitest'

import { dayOf } from '@/lib/format'
import {
  DISK_TECHNOLOGIES,
  DISK_TECHNOLOGY_LABEL,
  EMPTY_HARDWARE,
  hardwareLines,
  hardwareToFormInput,
  RAID_KIND_LABEL,
  RAID_KINDS,
  RAID_LEVEL_LABEL,
  RAID_LEVELS,
  RAID_MIN_DISKS,
  RENEWAL_MONTHS,
  renewalText,
  SERVER_DISKS_MAX,
  SERVER_RAID_GROUPS_MAX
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
  raidGroups: [],
  monthlyPriceCents: 4950,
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
      raidGroups: [],
      monthlyPriceCents: null,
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
    expect(issuesOf({ monthlyPrice: 'free' })).toEqual([['monthlyPrice', 'Enter the price in euro, such as 12.50.']])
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
      raidGroups: [],
      monthlyPrice: '49.50',
      renewalMonths: '12',
      renewalDate: '2026-01-31',
      idIsoImage: 'iso-1'
    })
  })

  it('leaves blank what is not known', () => {
    expect(hardwareToFormInput({ disks: [], raidGroups: [] })).toEqual(EMPTY_HARDWARE)
    expect(
      hardwareToFormInput({
        cpuCount: null,
        ramGb: null,
        disks: [],
        raidGroups: [],
        monthlyPriceCents: null,
        renewalMonths: null,
        renewalDate: null,
        isoImage: null
      })
    ).toEqual(EMPTY_HARDWARE)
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
    expect(hardwareLines({ disks: [], raidGroups: [], monthlyPriceCents: 0 })).toEqual([['Monthly price', '€0.00']])
    expect(hardwareLines({ disks: [], raidGroups: [] })).toEqual([])
    const unknown = { cpuCount: null, ramGb: null, disks: [], raidGroups: [], monthlyPriceCents: null, renewalMonths: null }

    expect(hardwareLines(unknown)).toEqual([])
  })
})

describe('the RAID groups of a server', () => {
  const disk = { sizeGb: '512', technology: 'NVME' } as const
  const group = (level: string, count: number, kind = 'SOFTWARE') => ({
    kind,
    level,
    disks: Array.from({ length: count }, () => disk)
  })

  it('are of two kinds and seven levels, 16 at most, each level with its fewest disks', () => {
    expect(RAID_KINDS).toEqual(['HARDWARE', 'SOFTWARE'])
    expect(RAID_KIND_LABEL).toEqual({ HARDWARE: 'Hardware', SOFTWARE: 'Software' })
    expect(RAID_LEVELS).toEqual(['RAID0', 'RAID1', 'RAID5', 'RAID6', 'RAID10', 'RAID50', 'RAID60'])
    expect(Object.values(RAID_LEVEL_LABEL)).toEqual(['RAID 0', 'RAID 1', 'RAID 5', 'RAID 6', 'RAID 10', 'RAID 50', 'RAID 60'])
    expect(RAID_MIN_DISKS).toEqual({ RAID0: 2, RAID1: 2, RAID5: 3, RAID6: 4, RAID10: 4, RAID50: 6, RAID60: 8 })
    expect(SERVER_RAID_GROUPS_MAX).toBe(16)
  })

  it('are read as typed, several of them', () => {
    const read = parse({ raidGroups: [group('RAID1', 2), group('RAID5', 3, 'HARDWARE')] }).data?.raidGroups

    expect(read?.map(({ kind, level, disks }) => [kind, level, disks.map(({ sizeGb }) => sizeGb)])).toEqual([
      ['SOFTWARE', 'RAID1', [512, 512]],
      ['HARDWARE', 'RAID5', [512, 512, 512]]
    ])
  })

  it.each(RAID_LEVELS)('refuses %s with one disk fewer than it takes', (level) => {
    const least = RAID_MIN_DISKS[level]

    expect(parse({ raidGroups: [group(level, least)] }).success).toBe(true)
    expect(issuesOf({ raidGroups: [group(level, least - 1)] })).toEqual([
      ['raidGroups.0.level', `${RAID_LEVEL_LABEL[level]} takes at least ${String(least)} disks.`]
    ])
  })

  it('go to the form and to the lines of a server, after its other disks', () => {
    const saved = {
      disks: [{ sizeGb: 960, technology: 'SATA' as const }],
      raidGroups: [
        {
          kind: 'SOFTWARE' as const,
          level: 'RAID1' as const,
          disks: [
            { sizeGb: 512, technology: 'NVME' as const },
            { sizeGb: 512, technology: 'NVME' as const }
          ]
        },
        { kind: 'HARDWARE' as const, level: 'RAID0' as const, disks: [{ sizeGb: 4000, technology: 'HDD' as const }] }
      ]
    }

    expect(hardwareToFormInput(saved).raidGroups).toEqual([
      { kind: 'SOFTWARE', level: 'RAID1', disks: [disk, disk] },
      { kind: 'HARDWARE', level: 'RAID0', disks: [{ sizeGb: '4000', technology: 'HDD' }] }
    ])
    expect(hardwareLines(saved)).toEqual([
      ['Disks', '960 GB SATA'],
      ['RAID group 1', 'Software RAID 1: 512 GB NVMe, 512 GB NVMe'],
      ['RAID group 2', 'Hardware RAID 0: 4,000 GB HDD']
    ])
  })

  it('writes the next renewal after the day it is counted from', () => {
    const renewing = { disks: [], raidGroups: [], renewalDate: '2026-01-31', nextRenewalOn: '2026-12-31' }

    expect(hardwareLines(renewing)).toEqual([
      ['Renewal date', dayOf('2026-01-31')],
      ['Next renewal', dayOf('2026-12-31')]
    ])
  })
})

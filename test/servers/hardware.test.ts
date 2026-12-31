import { describe, expect, it } from 'vitest'

import { dayOf } from '@/lib/format'
import {
  CURRENCIES,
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
  SERVER_GPU_MODELS_MAX,
  SERVER_GPU_QUANTITY_MAX,
  SERVER_RAID_GROUPS_MAX,
  speedText
} from '@/servers/hardware'
import { serverSchema } from '@/servers/schemas'

const WHOLE = 'Enter a whole number, 1 or more.'
/** What a disk's row says of it besides its size and technology, when nothing is. */
const UNSAID = { model: '', nvmeGen: '', sataSpeedMbps: '' }
const NO_ADDRESS_TYPED = {
  publicIpv4: '',
  publicIpv6: '',
  privateIpv4: '',
  privateIpv6: '',
  floatingIps: '',
  reverseDns: {},
  createdOn: ''
}
const NO_ADDRESS = { publicIpv4: [], publicIpv6: [], privateIpv4: [], privateIpv6: [], floatingIps: [], publicReverseDns: [] }

/** A form with a name, and `overrides` for what is said of the machine. */
const parse = (overrides: Record<string, unknown>) =>
  serverSchema.safeParse({ name: 'web', notes: '', ...NO_ADDRESS_TYPED, ...EMPTY_HARDWARE, cpuKind: 'VIRTUAL', ...overrides })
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
  networkCards: [],
  gpus: [
    { idGpu: 'gpu-1', name: 'RTX 4090', quantity: 2 },
    { idGpu: 'gpu-2', name: 'A100', quantity: 1 }
  ],
  monthlyPriceCents: 4950,
  monthlyPriceCurrency: 'EUR',
  renewalMonths: 12,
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
      model: null,
      cpuKind: 'VIRTUAL',
      cpuModel: null,
      cpuCount: null,
      cpuCores: null,
      cpuThreads: null,
      ramGb: null,
      disks: [],
      raidGroups: [],
      networkCards: [],
      gpus: [],
      monthlyPriceCents: null,
      monthlyPriceCurrency: 'EUR',
      renewalMonths: null,
      idIsoImage: null,
      createdOn: null
    })
  })

  it('reads what is typed: numbers, a price in cents, a period and an image', () => {
    expect(
      parse({
        cpuCount: ' 16 ',
        ramGb: '1',
        disks: [{ sizeGb: ' 512 ', technology: 'NVME', ...UNSAID }],
        monthlyPrice: '49.50',
        renewalMonths: '48',
        idIsoImage: 'iso-1'
      }).data
    ).toMatchObject({
      cpuCount: 16,
      ramGb: 1,
      disks: [{ sizeGb: 512, technology: 'NVME' }],
      monthlyPriceCents: 4950,
      monthlyPriceCurrency: 'EUR',
      renewalMonths: 48,
      idIsoImage: 'iso-1'
    })
    expect(parse({ cpuCount: '2147483647' }).success).toBe(true)
  })

  it.each(['0', '-1', '1.5', 'four', '2147483648'])('refuses %s as a count or a size', (text) => {
    expect(issuesOf({ cpuCount: text })).toEqual([['cpuCount', WHOLE]])
    expect(issuesOf({ ramGb: text })).toEqual([['ramGb', WHOLE]])
    expect(issuesOf({ disks: [{ sizeGb: text, technology: 'HDD', ...UNSAID }] })).toEqual([['disks.0.sizeGb', WHOLE]])
  })

  it('wants the size of a disk that is listed, a known technology and a known period', () => {
    expect(issuesOf({ disks: [{ sizeGb: '', technology: 'HDD', ...UNSAID }] })).toEqual([['disks.0.sizeGb', WHOLE]])
    expect(parse({ disks: [{ sizeGb: '1', technology: 'SSD', ...UNSAID }] }).success).toBe(false)
    expect(parse({ renewalMonths: '3' }).success).toBe(false)
  })

  it('says why a price is refused', () => {
    expect(issuesOf({ monthlyPrice: 'free' })).toEqual([['monthlyPrice', 'Enter the price as a number, such as 12.50.']])
  })
})

describe('the GPUs of the server form', () => {
  const TWICE = 'This model is already listed: change its quantity instead.'
  const RANGE = 'Enter a whole number from 1 to 64.'
  const gpu = { idGpu: 'gpu-1', quantity: '1' }

  it('are 16 models at most, of 64 each', () => {
    expect(SERVER_GPU_MODELS_MAX).toBe(16)
    expect(SERVER_GPU_QUANTITY_MAX).toBe(64)
  })

  it('reads each model with its quantity as a number', () => {
    const typed = [
      { idGpu: 'gpu-1', quantity: ' 64 ' },
      { idGpu: 'gpu-2', quantity: '1' }
    ]

    expect(parse({ gpus: typed }).data?.gpus).toEqual([
      { idGpu: 'gpu-1', quantity: 64 },
      { idGpu: 'gpu-2', quantity: 1 }
    ])
  })

  it.each(['', '0', '65', '1.5', 'two'])('refuses a quantity of «%s»', (quantity) => {
    expect(issuesOf({ gpus: [{ ...gpu, quantity }] })).toEqual([['gpus.0.quantity', RANGE]])
  })

  it('wants a model in each row', () => {
    expect(issuesOf({ gpus: [{ ...gpu, idGpu: '' }] })).toEqual([['gpus.0.idGpu', 'Choose a GPU model.']])
  })

  it('refuses a model listed twice, on each row after the first', () => {
    const listed = [gpu, { ...gpu, idGpu: 'gpu-2' }, gpu, gpu]

    expect(issuesOf({ gpus: listed })).toEqual([
      ['gpus.2.idGpu', TWICE],
      ['gpus.3.idGpu', TWICE]
    ])
    expect(parse({ gpus: listed }).error?.issues.map((issue) => issue.code)).toEqual(['custom', 'custom'])
  })
})

describe('the CPU, the disks and the network cards of the server form', () => {
  const disk = { sizeGb: '1', model: ' ', nvmeGen: '4', sataSpeedMbps: '6000' }

  it('wants the kind of CPU', () => {
    expect(issuesOf({ cpuKind: '' })).toEqual([['cpuKind', 'Choose virtual or physical.']])
  })

  it('wants whole sockets, cores and threads of a physical CPU, and drops the cores and threads of a virtual one', () => {
    expect(issuesOf({ cpuKind: 'PHYSICAL', cpuCount: '1', cpuCores: 'many', cpuThreads: ' ' })).toEqual([
      ['cpuCores', WHOLE],
      ['cpuThreads', 'Enter the threads of each CPU.']
    ])
    expect(parse({ cpuCores: 'typed before', cpuThreads: '8' }).data).toMatchObject({ cpuCores: null, cpuThreads: null })
  })

  it('keeps a generation on an NVMe disk alone and a speed on a SATA one alone', () => {
    const disks = (['NVME', 'SATA', 'HDD'] as const).map((technology) => ({ ...disk, technology }))

    expect(parse({ disks }).data?.disks).toEqual([
      { sizeGb: 1, technology: 'NVME', model: null, nvmeGen: 4, sataSpeedMbps: null },
      { sizeGb: 1, technology: 'SATA', model: null, nvmeGen: null, sataSpeedMbps: 6000 },
      { sizeGb: 1, technology: 'HDD', model: null, nvmeGen: null, sataSpeedMbps: null }
    ])
  })

  it('holds a model to 100 characters', () => {
    expect(issuesOf({ model: 'x'.repeat(101) })).toEqual([['model', 'The model is at most 100 characters.']])
    expect(parse({ cpuModel: 'x'.repeat(100) }).success).toBe(true)
  })

  it('writes a saved disk and network card as the fields hold them', () => {
    const typed = hardwareToFormInput({
      disks: [{ sizeGb: 1, technology: 'NVME', nvmeGen: 4, model: 'PM9A3' }],
      raidGroups: [],
      gpus: [],
      networkCards: [
        { ports: 2, speedMbps: 100, model: 'X' },
        { ports: 1, speedMbps: 1000 }
      ],
      monthlyPriceCurrency: 'EUR'
    })

    expect(typed.disks).toEqual([{ sizeGb: '1', technology: 'NVME', model: 'PM9A3', nvmeGen: '4', sataSpeedMbps: '' }])
    expect(typed.networkCards).toEqual([
      { ports: '2', speedMbps: '100', model: 'X' },
      { ports: '1', speedMbps: '1000', model: '' }
    ])
  })

  it.each([
    [{ cpuKind: 'VIRTUAL', cpuCount: 4, cpuModel: 'EPYC' }, 'Virtual: 4 vCPUs (EPYC)'],
    [{ cpuKind: 'VIRTUAL' }, 'Virtual'],
    [{ cpuKind: 'PHYSICAL', cpuCount: 1, cpuCores: 8, cpuThreads: 16 }, 'Physical: 1 × CPU, 8 cores and 16 threads each'],
    [{ cpuModel: 'Xeon' }, 'Xeon'],
    [{ cpuCount: 2, cpuModel: 'Xeon' }, '2 (Xeon)']
  ] as const)('writes the CPUs of %o', (cpu, text) => {
    const server = { ...cpu, disks: [], raidGroups: [], gpus: [], networkCards: [], monthlyPriceCurrency: 'EUR' as const }

    expect(hardwareLines(server).machine).toEqual([['CPUs', text]])
  })

  it('writes a speed under a gigabit in megabits', () => {
    expect([speedText(100), speedText(2500)]).toEqual(['100 Mbit/s', '2.5 Gbit/s'])
  })
})

describe('hardwareToFormInput', () => {
  it('writes what is saved as the fields hold it', () => {
    expect(hardwareToFormInput(SAVED)).toEqual({
      model: '',
      cpuKind: '',
      cpuModel: '',
      cpuCount: '16',
      cpuCores: '',
      cpuThreads: '',
      ramGb: '64',
      disks: [
        { sizeGb: '512', technology: 'NVME', model: '', nvmeGen: '', sataSpeedMbps: '' },
        { sizeGb: '4000', technology: 'HDD', model: '', nvmeGen: '', sataSpeedMbps: '' },
        { sizeGb: '960', technology: 'SATA', model: '', nvmeGen: '', sataSpeedMbps: '' }
      ],
      raidGroups: [],
      networkCards: [],
      gpus: [
        { idGpu: 'gpu-1', quantity: '2' },
        { idGpu: 'gpu-2', quantity: '1' }
      ],
      monthlyPrice: '49.50',
      monthlyPriceCurrency: 'EUR',
      renewalMonths: '12',
      idIsoImage: 'iso-1'
    })
  })

  it('leaves blank what is not known', () => {
    expect(hardwareToFormInput({ disks: [], raidGroups: [], gpus: [], networkCards: [], monthlyPriceCurrency: 'EUR' })).toEqual(
      EMPTY_HARDWARE
    )
    expect(
      hardwareToFormInput({
        cpuCount: null,
        ramGb: null,
        disks: [],
        raidGroups: [],
        networkCards: [],
        gpus: [],
        monthlyPriceCents: null,
        monthlyPriceCurrency: 'EUR',
        renewalMonths: null,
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
    const bare = { disks: [], raidGroups: [], gpus: [], networkCards: [] }
    expect(hardwareToFormInput({ ...bare, monthlyPriceCurrency: 'GBP' }).monthlyPriceCurrency).toBe('GBP')
    expect(
      hardwareLines({
        disks: [],
        raidGroups: [],
        gpus: [],
        networkCards: [],
        monthlyPriceCents: 1250,
        monthlyPriceCurrency: 'GBP'
      }).cost
    ).toEqual([['Monthly price', '£12.50']])
  })
})

describe('hardwareLines', () => {
  it('writes a line for each item that is known, the disks in their order, the cost apart', () => {
    expect(hardwareLines(SAVED)).toEqual({
      machine: [
        ['CPUs', '16'],
        ['RAM', '64 GB'],
        ['Disks', '512 GB NVMe, 4,000 GB HDD, 960 GB SATA'],
        ['GPUs', 'RTX 4090 × 2, A100']
      ],
      cost: [
        ['Monthly price', '€49.50'],
        ['Renewal', 'Every 12 months']
      ]
    })
  })

  it('writes no renewal of every month beside a monthly price, and writes it when there is none', () => {
    const monthly = {
      disks: [],
      raidGroups: [],
      gpus: [],
      networkCards: [],
      monthlyPriceCurrency: 'EUR' as const,
      renewalMonths: 1
    }

    expect(hardwareLines({ ...monthly, monthlyPriceCents: 1250 }).cost).toEqual([['Monthly price', '€12.50']])
    expect(hardwareLines(monthly).cost).toEqual([['Renewal', 'Every month']])
  })

  it('writes a price of nothing, and nothing when nothing is known', () => {
    expect(
      hardwareLines({ disks: [], raidGroups: [], gpus: [], networkCards: [], monthlyPriceCents: 0, monthlyPriceCurrency: 'EUR' })
        .cost
    ).toEqual([['Monthly price', '€0.00']])
    expect(hardwareLines({ disks: [], raidGroups: [], gpus: [], networkCards: [], monthlyPriceCurrency: 'EUR' })).toEqual({
      machine: [],
      cost: []
    })
    expect(
      hardwareLines({
        cpuCount: null,
        ramGb: null,
        disks: [],
        raidGroups: [],
        networkCards: [],
        gpus: [],
        monthlyPriceCents: null,
        monthlyPriceCurrency: 'EUR',
        renewalMonths: null
      })
    ).toEqual({ machine: [], cost: [] })
  })

  it('writes the next renewal', () => {
    const renewing = { disks: [], raidGroups: [], gpus: [], networkCards: [], nextRenewalOn: '2026-12-31' }

    expect(hardwareLines({ ...renewing, monthlyPriceCurrency: 'EUR' }).cost).toEqual([['Next renewal', dayOf('2026-12-31')]])
  })
})

describe('the RAID groups of a server', () => {
  const disk = { sizeGb: '512', technology: 'NVME', ...UNSAID } as const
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
    expect(parse({ raidGroups: [group(level, least - 1)] }).error?.issues.map((issue) => issue.code)).toEqual(['custom'])
  })

  it('go to the form and to the lines of a server, after its other disks', () => {
    const saved = {
      disks: [{ sizeGb: 960, technology: 'SATA' as const }],
      gpus: [],
      networkCards: [],
      monthlyPriceCurrency: 'EUR' as const,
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
      { kind: 'HARDWARE', level: 'RAID0', disks: [{ sizeGb: '4000', technology: 'HDD', ...UNSAID }] }
    ])
    expect(hardwareLines(saved).machine).toEqual([
      ['Disks', '960 GB SATA'],
      ['RAID group 1', 'Software RAID 1: 512 GB NVMe, 512 GB NVMe'],
      ['RAID group 2', 'Hardware RAID 0: 4,000 GB HDD']
    ])
  })
})

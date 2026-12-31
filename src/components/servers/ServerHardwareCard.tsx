import type { ReactNode } from 'react'

import { DetailList } from '@/components/ui/Details'
import { IconCpu, IconDisk, IconEuro, IconGpu, IconRam, IconSwap } from '@/components/ui/icons'
import type { Hardware } from '@/servers/hardware'
import { hardwareLines } from '@/servers/hardware'

/** The values that have an icon before them. */
const ICONS: Partial<Record<string, ReactNode>> = {
  CPUs: <IconCpu />,
  RAM: <IconRam />,
  Disks: <IconDisk />,
  GPUs: <IconGpu />,
  'Monthly price': <IconEuro />
}

/** A RAID group is disks too, whatever its number, and every network card has one icon. */
const iconOf = (label: string) => {
  if (label.startsWith('RAID group ')) return <IconDisk />
  if (label.startsWith('Network card ')) return <IconSwap />

  return ICONS[label]
}

/** A line with the icon of its label. */
const withIcon = ([label, value]: readonly [string, string]) => [label, value, iconOf(label)] as const

/**
 * What is known of a server's machine and of what it costs: the machine on a row of its own, the rest under it. Nothing at all
 * when nothing is.
 */
export const ServerHardwareCard = ({ server }: { server: Hardware }) => {
  const image = server.isoImage
  const { machine, cost } = hardwareLines(server)
  const rest = [
    ...cost.map(withIcon),
    ...(image == null
      ? []
      : [
          [
            'ISO image',
            <span className="flex items-center gap-2">
              {image.imageDataUrl == null ? null : <img src={image.imageDataUrl} alt="" className="size-8 object-contain" />}
              {image.name}
            </span>
          ] as const
        ])
  ]

  if (machine.length === 0 && rest.length === 0) return null

  return (
    <section aria-label="Server info" className="rounded-box border border-line bg-surface p-6">
      <h2 className="mb-4 text-lg font-semibold">Server info</h2>
      <div className="flex flex-col gap-4">
        {machine.length === 0 ? null : <DetailList lines={machine.map(withIcon)} inRow />}
        {rest.length === 0 ? null : <DetailList lines={rest} />}
      </div>
    </section>
  )
}

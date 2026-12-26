import type { ReactNode } from 'react'

import { DetailList } from '@/components/ui/Details'
import { IconCpu, IconDisk, IconEuro, IconGpu, IconRam } from '@/components/ui/icons'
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

/** A RAID group is disks too, whatever its number. */
const iconOf = (label: string) => (label.startsWith('RAID group ') ? <IconDisk /> : ICONS[label])

/** What is known of a server's machine and of what it costs. Nothing at all when nothing is. */
export const ServerHardwareCard = ({ server }: { server: Hardware }) => {
  const image = server.isoImage
  const lines = hardwareLines(server)

  if (lines.length === 0 && image == null) return null

  return (
    <section aria-label="Server info" className="rounded-box border border-line bg-surface p-6">
      <h2 className="mb-4 text-lg font-semibold">Server info</h2>
      <DetailList
        lines={[
          ...lines.map(([label, value]) => [label, value, iconOf(label)] as const),
          ...(image == null
            ? []
            : [
                [
                  'ISO image',
                  <span className="flex items-center gap-2">
                    {image.imageDataUrl == null ? null : (
                      <img src={image.imageDataUrl} alt="" className="size-8 object-contain" />
                    )}
                    {image.name}
                  </span>
                ] as const
              ])
        ]}
      />
    </section>
  )
}

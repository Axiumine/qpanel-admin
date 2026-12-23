import { DetailList } from '@/components/ui/Details'
import type { Hardware } from '@/servers/hardware'
import { hardwareLines } from '@/servers/hardware'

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
          ...lines,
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

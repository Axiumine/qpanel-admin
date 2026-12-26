import type { ReactNode } from 'react'

interface Props {
  readonly name: ReactNode
  readonly iconDataUrl: string | null | undefined
}

/** A name with its icon before it: a registrar's in a table, a datacenter provider's wherever it is named. */
export const IconName = ({ name, iconDataUrl }: Props) => (
  <span className="flex items-center gap-2">
    {/* The room of an icon is kept where there is none, so that the names stand in one line. */}
    <span className="flex size-8 shrink-0">
      {iconDataUrl == null ? null : <img src={iconDataUrl} alt="" className="size-8 object-contain" />}
    </span>
    {name}
  </span>
)

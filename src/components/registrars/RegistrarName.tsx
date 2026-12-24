interface Props {
  readonly name: string
  readonly iconDataUrl: string | null | undefined
}

/** A registrar's name in a table, its icon before it. */
export const RegistrarName = ({ name, iconDataUrl }: Props) => (
  <span className="flex items-center gap-2">
    {/* The room of an icon is kept where there is none, so that the names stand in one line. */}
    <span className="flex size-8 shrink-0">
      {iconDataUrl == null ? null : <img src={iconDataUrl} alt="" className="size-8 object-contain" />}
    </span>
    {name}
  </span>
)

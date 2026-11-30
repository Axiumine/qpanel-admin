import { IconButton } from '@/components/ui/IconButton'
import { IconCopy } from '@/components/ui/icons'
import { useCopyNotice } from '@/lib/useCopyNotice'

interface CopyBoxProps {
  /** What the text is, shown above it. */
  label: string
  /** What the copy button names, when the label alone could be two boxes of one page. */
  copyName?: string
  /** ⚠️ Never a secret: it is shown as it is. */
  text: string
}

/** A text of one or more lines in a box, with its copy button inside it, at the top right corner. */
export const CopyBox = ({ label, copyName = label, text }: CopyBoxProps) => {
  const { copy } = useCopyNotice()

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-ink-muted">{label}</span>
      <div className="flex items-start rounded-box border border-line bg-surface">
        <pre translate="no" className="min-w-0 flex-1 p-2.5 text-xs break-all whitespace-pre-wrap">
          <code>{text}</code>
        </pre>
        <IconButton variant="bare" label={`Copy ${copyName}`} onClick={() => void copy(text)}>
          <IconCopy />
        </IconButton>
      </div>
    </div>
  )
}

import { useState } from 'react'

import { IconButton } from '@/components/ui/IconButton'
import { IconDownload } from '@/components/ui/icons'
import { useToasts } from '@/lib/toasts'

export const EXPORT_DONE = 'CSV file saved.'
export const EXPORT_FAILED = 'Nothing was exported: the list could not be read. Try again in a moment.'

interface ExportButtonProps {
  label: string
  /** Reads the list and saves the file, and answers whether it did. */
  onExport: () => Promise<boolean>
}

/** The button that saves a list as CSV. It stays off while it works, so that one press is one file, and says how it ended. */
export const ExportButton = ({ label, onExport }: ExportButtonProps) => {
  const [working, setWorking] = useState(false)
  const toasts = useToasts()

  const run = async () => {
    setWorking(true)
    const saved = await onExport()
    setWorking(false)
    toasts.show(
      saved ? { message: EXPORT_DONE, channel: 'export' } : { message: EXPORT_FAILED, tone: 'error', channel: 'export' }
    )
  }

  return (
    <IconButton
      label={label}
      disabled={working}
      onClick={() => {
        void run()
      }}
    >
      <IconDownload />
    </IconButton>
  )
}

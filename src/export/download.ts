/** Saves `text` as a file the browser downloads. The address of the data is given back once the download has started. */
export const downloadCsv = (fileName: string, text: string): void => {
  const address = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = address
  link.download = fileName
  link.click()
  setTimeout(() => {
    URL.revokeObjectURL(address)
  }, 0)
}

/** `clients-2026-12-21.csv`: what was exported, and the UTC day. */
export const csvFileName = (subject: string): string => `${subject}-${new Date().toISOString().slice(0, 10)}.csv`

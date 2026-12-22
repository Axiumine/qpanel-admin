import { useState } from 'react'

import { useToasts } from '@/lib/toasts'

/**
 * The delete of a row of a list page. `send` asks the service and answers why it refused (a sentence, kept in `refusal`), or `null`
 * when the row is gone: then a toast names it and `reload` reads the list again, which a delete does not do by itself.
 */
export const useRowDelete = <Row extends { readonly name: string }>(
  send: (row: Row) => Promise<string | null>,
  reload: () => void
) => {
  const [refusal, setRefusal] = useState<string | null>(null)
  const toasts = useToasts()

  const remove = async (row: Row) => {
    const failure = await send(row)
    setRefusal(failure)

    if (failure !== null) return

    toasts.show({ message: `Deleted ${row.name}.` })
    reload()
  }

  return { refusal, remove }
}

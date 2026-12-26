import { useToasts } from '@/lib/toasts'
import { useErrorToast } from '@/lib/useErrorToast'

/**
 * The delete of a row of a list page. `send` asks the service and answers why it refused (a sentence, said in a toast), or `null`
 * when the row is gone: then a toast names it and `reload` reads the list again, which a delete does not do by itself.
 */
export const useRowDelete = <Row extends { readonly name: string }>(
  send: (row: Row) => Promise<string | null>,
  reload: () => void
) => {
  const report = useErrorToast()
  const toasts = useToasts()

  const remove = async (row: Row) => {
    const failure = await send(row)
    report(failure)

    if (failure !== null) return

    toasts.show({ message: `Deleted ${row.name}.` })
    reload()
  }

  return { remove }
}

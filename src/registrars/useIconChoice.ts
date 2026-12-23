import type { ChangeEvent } from 'react'
import { useRef, useState } from 'react'

import { prepareIcon } from '@/registrars/icon'
import type { IconChange } from '@/registrars/iconChange'

const KEEP: IconChange = { kind: 'keep' }
const REMOVE: IconChange = { kind: 'remove' }

/**
 * The icon of a form is not a form field: it is what the admin has done to it (`IconChange`) and a message about the file they
 * last chose. A chosen file is checked (type, size) before it is read, cut to a square when it is not one, then read once into
 * component state as `{ mime, base64 }` (`prepareIcon`); the file input itself is emptied at once, so that choosing the same
 * file again after removing it is a change the browser reports.
 *
 * That takes a while, and only the last thing the admin did counts: a file that is ready after another was chosen, or after
 * "Remove icon", is dropped. Until the file is ready (`preparing`) the form must not be saved.
 */
export const useIconChoice = () => {
  const [icon, setIcon] = useState<IconChange>(KEEP)
  const [error, setError] = useState<string | undefined>(undefined)
  const [preparing, setPreparing] = useState(false)
  /** Which choice of a file is still wanted: another choice, or "Remove icon", takes its place. */
  const wanted = useRef<symbol | null>(null)

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''

    if (file === undefined) return

    const mine = Symbol()
    wanted.current = mine
    setPreparing(true)

    const prepared = await prepareIcon(file)

    if (wanted.current !== mine) return

    setPreparing(false)

    if ('problem' in prepared) {
      setError(prepared.problem)
      return
    }

    setIcon({ kind: 'replace', icon: prepared.icon })
    setError(undefined)
  }

  const remove = () => {
    wanted.current = null
    setPreparing(false)
    setIcon(REMOVE)
  }

  return { icon, error, preparing, choose, remove }
}

import type { IconInput } from '@gql/adminResource/graphql'

import { iconDataUrl } from '@/registrars/icon'

/**
 * What the admin has done to the icon on the form, which is one of three things and not a file that may or may not be there:
 *
 * - `keep`: nothing. The saved icon, if there is one, stays. A form for a new registrar starts here with no icon at all.
 * - `remove`: the admin pressed "Remove icon".
 * - `replace`: the admin chose a file, already checked and read.
 */
export type IconChange =
  { readonly kind: 'keep' } | { readonly kind: 'remove' } | { readonly kind: 'replace'; readonly icon: IconInput }

/** The icon the form draws: the new file, the saved icon, or none. */
export const shownIcon = (change: IconChange, saved: string | null): string | null => {
  switch (change.kind) {
    case 'replace':
      return iconDataUrl(change.icon)
    case 'remove':
      return null
    case 'keep':
      return saved
  }
}

/**
 * The `icon` of `RegistrarInput` and `RegistrarUpdateInput`. ⚠️ Absent and `null` are different words to the service: **absent leaves
 * the icon alone, `null` removes it**. So `keep` says nothing at all (the key is not there), and `remove` says `null`.
 */
export const iconVariables = (change: IconChange): { icon?: IconInput | null } => {
  switch (change.kind) {
    case 'replace':
      return { icon: change.icon }
    case 'remove':
      return { icon: null }
    case 'keep':
      return {}
  }
}

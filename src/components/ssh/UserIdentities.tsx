import { useState } from 'react'
import { useClient, useQuery } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { SetSshUserIdentitiesDocument } from '@/api/operations/adminResource/setSshUserIdentities'
import { SshIdentityOptionsDocument } from '@/api/operations/adminResource/sshIdentityOptions'
import { Badge } from '@/components/ui/Badge'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconLink, IconUnlink, IconX } from '@/components/ui/icons'
import { Loading } from '@/components/ui/Loading'
import { SelectField } from '@/components/ui/SelectField'
import { SSH_IDENTITIES_LOAD_UNAVAILABLE, sshLinkFailure } from '@/ssh/messages'
import type { SshUser } from '@/ssh/outputs'
import { KEY_KIND_LABEL } from '@/ssh/schemas'

interface PickerProps {
  username: string
  /** The identities the user already has, which are not offered again. */
  linked: ReadonlySet<string>
  onPick: (id: string) => void
}

/** The identities that can still be linked, asked of the service when the picker is opened. */
const Picker = ({ username, linked, onPick }: PickerProps) => {
  const [{ data, error }] = useQuery({
    query: SshIdentityOptionsDocument,
    context: CTX_ADMIN_RESOURCE,
    requestPolicy: 'network-only'
  })

  if (error !== undefined) return <FormError message={SSH_IDENTITIES_LOAD_UNAVAILABLE} />
  if (data === undefined) return <Loading label="Loading the identities…" />

  const free = data.sshIdentities.items.filter(({ id }) => !linked.has(id))

  if (free.length === 0) return <p className="text-sm text-ink-muted">No other shared identity to link.</p>

  return (
    <div className="max-w-xl">
      <SelectField
        label={`Identity to link to ${username}`}
        value=""
        onChange={(event) => {
          onPick(event.target.value)
        }}
      >
        <option value="">Choose an identity</option>
        {free.map(({ id, label }) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </SelectField>
    </div>
  )
}

interface UserIdentitiesProps {
  user: SshUser
  /** Called after an identity was linked or unlinked: the page asks the service for the server again. */
  onChanged: () => void
}

/**
 * The shared identities (keys that many users have) linked to one SSH user. The commands use them as they use the user's own keys. Linking
 * and unlinking send the whole list; neither deletes anything, so neither asks first.
 */
export const UserIdentities = ({ user, onChanged }: UserIdentitiesProps) => {
  const client = useClient()
  const [picking, setPicking] = useState(false)
  const [refusal, setRefusal] = useState<string | null>(null)
  const linked = user.identities.map(({ id }) => id)

  const set = async (idIdentities: readonly string[]) => {
    const variables = { idSshUser: user.id, idIdentities: [...idIdentities] }
    const result = await client.mutation(SetSshUserIdentitiesDocument, variables, CTX_ADMIN_RESOURCE).toPromise()

    if (result.data?.setSshUserIdentities === undefined) {
      setRefusal(sshLinkFailure(result.error))
      return
    }

    setRefusal(null)
    setPicking(false)
    onChanged()
  }

  return (
    <section aria-label={`Shared identities of ${user.username}`} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h4 className="text-sm font-semibold">Shared identities</h4>
        <IconButton
          label={picking ? `Cancel linking to ${user.username}` : `Link identity to ${user.username}`}
          tooltip={picking ? 'Cancel' : 'Link identity'}
          onClick={() => {
            setRefusal(null)
            setPicking((open) => !open)
          }}
        >
          {picking ? <IconX /> : <IconLink />}
        </IconButton>
      </div>

      {picking ? <Picker username={user.username} linked={new Set(linked)} onPick={(id) => void set([...linked, id])} /> : null}
      {refusal === null ? null : <FormError message={refusal} />}
      {user.identities.length === 0 ? <p className="text-sm text-ink-muted">No shared identities.</p> : null}
      {user.identities.map((identity) => (
        <div
          key={identity.id}
          role="group"
          aria-label={`Identity ${identity.label}`}
          className="flex flex-wrap items-center justify-between gap-2 rounded-box border border-line p-3"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold break-words">
              {identity.label}
              <Badge tone="neutral">{KEY_KIND_LABEL[identity.kind]}</Badge>
            </p>
            {identity.location ? <p className="font-mono text-xs break-all text-ink-muted">{identity.location}</p> : null}
          </div>
          <IconButton
            variant="danger"
            label={`Unlink identity ${identity.label} from ${user.username}`}
            tooltip="Unlink identity"
            onClick={() => void set(linked.filter((id) => id !== identity.id))}
          >
            <IconUnlink />
          </IconButton>
        </div>
      ))}
    </section>
  )
}

import { useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { SetSshUserIdentitiesDocument } from '@/api/operations/adminResource/setSshUserIdentities'
import { Badge } from '@/components/ui/Badge'
import { FormError } from '@/components/ui/FormError'
import { IconButton } from '@/components/ui/IconButton'
import { IconLink, IconUnlink, IconX } from '@/components/ui/icons'
import { SearchPicker } from '@/components/ui/SearchPicker'
import { useSshIdentityOptions } from '@/domains/options'
import { useSentSinceRead } from '@/lib/useSentSinceRead'
import { sshLinkFailure } from '@/ssh/messages'
import type { SshUser } from '@/ssh/outputs'
import { KEY_KIND_LABEL, SSH_IDENTITIES_PER_USER_MAX } from '@/ssh/schemas'

interface PickerProps {
  username: string
  /** The identities the user already has, which are not offered again. */
  linked: readonly string[]
  onPick: (id: string) => void
}

/** A search of the identities that can still be linked: one is linked only when it is chosen, with Enter or a click. */
const Picker = ({ username, linked, onPick }: PickerProps) => {
  const useFree = (term: string, paused: boolean) => useSshIdentityOptions(linked, term, paused)

  return (
    <div className="max-w-xl">
      <SearchPicker
        label={`Identity to link to ${username}`}
        selected={null}
        useSearch={useFree}
        onSelect={({ id }) => {
          onPick(id)
        }}
      />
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
  const [saving, setSaving] = useState(false)
  const [sent, remember] = useSentSinceRead<SshUser['identities'], readonly string[]>(user.identities)
  // The whole list is sent each time: it starts from the last one sent, and no second change starts while one is being saved.
  const linked = sent ?? user.identities.map(({ id }) => id)
  const full = linked.length >= SSH_IDENTITIES_PER_USER_MAX

  const set = async (idIdentities: readonly string[]) => {
    const variables = { idSshUser: user.id, idIdentities: [...idIdentities] }
    setSaving(true)
    const result = await client.mutation(SetSshUserIdentitiesDocument, variables, CTX_ADMIN_RESOURCE).toPromise()
    setSaving(false)

    if (result.data?.setSshUserIdentities === undefined) {
      setRefusal(sshLinkFailure(result.error))
      return
    }

    remember(idIdentities)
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
          disabled={full && !picking}
          onClick={() => {
            setRefusal(null)
            setPicking((open) => !open)
          }}
        >
          {picking ? <IconX /> : <IconLink />}
        </IconButton>
      </div>

      {picking && !saving ? (
        <Picker username={user.username} linked={linked} onPick={(id) => void set([...linked, id])} />
      ) : null}
      {full ? (
        <p className="text-xs text-ink-muted">{`A user has at most ${String(SSH_IDENTITIES_PER_USER_MAX)} shared identities.`}</p>
      ) : null}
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
            disabled={saving}
            onClick={() => void set(linked.filter((id) => id !== identity.id))}
          >
            <IconUnlink />
          </IconButton>
        </div>
      ))}
    </section>
  )
}

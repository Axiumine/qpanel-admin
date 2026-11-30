import { buildConnectionOutputs } from '@thedoctorweb_agency/qpanel-common/connection/outputs'
import type { ConnectionOutput } from '@thedoctorweb_agency/qpanel-common/connection/types'

import type { ConnectionDescription } from '@/connection/describe'

/**
 * What qpanel-common's `buildConnectionOutputs` makes of this input, or nothing when the library cannot write it safely (no node, a
 * host or a port it refuses, a user name or a password it cannot carry). Its error never quotes a value, and none of it is kept.
 */
const build = (description: ConnectionDescription, password: string | null): readonly ConnectionOutput[] => {
  try {
    return buildConnectionOutputs({ ...description, password })
  } catch {
    return []
  }
}

/** An output of the SRV record's connection, told apart from the plain one of the same name by its id and its label. */
const asSrv = (output: ConnectionOutput): ConnectionOutput => ({
  ...output,
  id: `${output.id}.srv`,
  label: `${output.label} (SRV)`
})

/**
 * Every output of one credential, or `null` when there is none the library can write.
 *
 * The connection through the nodes comes first, always: what the library writes for the instance as if it had no SRV host. The
 * library writes only `mongodb+srv` for an instance that has one, so it is asked a second time with the host, and what that adds
 * follows, each marked as SRV. An output with the same text as a plain one (the create script) is not listed again, which leaves
 * nothing to add for an instance with no SRV host, or of an engine that has no such thing. ⚠️ Both are built with the same
 * `password`: masked together, revealed together.
 */
export const connectionOutputs = (
  description: ConnectionDescription,
  password: string | null
): readonly ConnectionOutput[] | null => {
  const plain = build({ ...description, instance: { ...description.instance, srvHost: null } }, password)
  const listed = new Set(plain.map(({ text }) => text))
  const srv = build(description, password).filter(({ text }) => !listed.has(text))
  const outputs = [...plain, ...srv.map(asSrv)]

  return outputs.length === 0 ? null : outputs
}

import { CopyBox } from '@/components/ssh/CopyBox'
import { StoredSecret } from '@/components/ssh/StoredSecret'
import type { SshKey } from '@/ssh/outputs'

/** What a key of a user and a shared identity both show: where its file is, its public texts and the ids of its stored secrets. */
export type ShownKey = Pick<
  SshKey,
  'location' | 'publicKey' | 'certificate' | 'privateKeySecretId' | 'passphraseSecretId' | 'pinSecretId'
>

/** The stored secrets of a key, each with what it is called. */
const secretsOf = (key: ShownKey): readonly { readonly noun: string; readonly id: string }[] =>
  [
    { noun: 'private key', id: key.privateKeySecretId },
    { noun: 'passphrase', id: key.passphraseSecretId },
    { noun: 'PIN', id: key.pinSecretId }
  ].flatMap(({ noun, id }) => (id ? [{ noun, id }] : []))

/** What is kept of one key, under its heading. `owner` names it on the buttons. */
export const KeyDetails = ({ sshKey, owner }: { sshKey: ShownKey; owner: string }) => (
  <>
    {sshKey.location ? (
      <p className="text-sm">
        <span className="mr-2 text-ink-muted">File</span>
        <span className="font-mono break-all">{sshKey.location}</span>
      </p>
    ) : null}
    {sshKey.publicKey ? <CopyBox label="Public key" copyName={`public key of ${owner}`} text={sshKey.publicKey} /> : null}
    {sshKey.certificate ? <CopyBox label="Certificate" copyName={`certificate of ${owner}`} text={sshKey.certificate} /> : null}
    {secretsOf(sshKey).map(({ noun, id }) => (
      <StoredSecret key={noun} secretId={id} noun={noun} owner={owner} />
    ))}
  </>
)

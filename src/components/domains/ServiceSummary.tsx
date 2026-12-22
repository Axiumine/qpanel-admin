import type { ListedService } from '@/components/domains/ServiceTable'
import { NoteText } from '@/components/ui/NoteText'
import { WebLink } from '@/components/ui/WebLink'
import { serviceAddress } from '@/domains/address'
import { serviceBilling } from '@/domains/price'

interface ServiceSummaryProps {
  /** A service as it is listed. One not saved yet has no id, and its server is told apart. */
  service: Omit<ListedService, 'id' | 'server'>
  /** The server it runs on, as a person tells it (`serverLabel`), if it has one. */
  server: string | undefined
}

/**
 * What a service is, line by line: its name, its server, where it listens, its version, its address and its repository, what it is
 * billed and its note.
 */
export const ServiceSummary = ({ service, server }: ServiceSummaryProps) => {
  const address = serviceAddress(service)
  const billing = serviceBilling(service)

  return (
    <div className="flex flex-col text-sm">
      <span className="font-medium">{service.name}</span>
      {server === undefined ? null : <span className="text-ink-muted">Server {server}</span>}
      {address === null ? null : <span className="text-ink-muted">{address}</span>}
      {service.version ? <span className="text-ink-muted">Version {service.version}</span> : null}
      <WebLink address={service.url} className="break-all" />
      <WebLink address={service.repositoryUrl} className="break-all" />
      {billing === null ? null : <span className="text-ink-muted">{billing}</span>}
      {service.notes ? <NoteText>{service.notes}</NoteText> : null}
    </div>
  )
}

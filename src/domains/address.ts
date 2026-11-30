/**
 * Where a service listens, as a line of the tree says it: the host with the port (an IPv6 host in brackets, so that the port is told
 * apart), the host alone, `Port 5432` when only the port is known, and `null` when neither is.
 */
export const serviceAddress = ({
  host,
  port
}: {
  readonly host?: string | null
  readonly port?: number | null
}): string | null => {
  if (host == null) return port == null ? null : `Port ${String(port)}`
  if (port == null) return host

  return `${host.includes(':') ? `[${host}]` : host}:${String(port)}`
}

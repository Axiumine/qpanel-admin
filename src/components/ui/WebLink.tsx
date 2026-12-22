import { isWebAddress } from '@/lib/webAddress'

interface WebLinkProps {
  /** The address as the service answered it. Nothing is drawn without one. */
  address: string | null | undefined
  /** How wide it may be and how it wraps, which is the place's to say. */
  className: string
}

/**
 * A stored address: a link that opens in a new tab, which is told nothing of this one, when it is a web address, and plain text
 * otherwise. ⚠️ Never the `href` of anything but `http` and `https`. Its title holds it whole, for a place that cuts it short.
 */
export const WebLink = ({ address, className }: WebLinkProps) => {
  if (!address) return null

  if (!isWebAddress(address)) {
    return (
      <span title={address} className={className}>
        {address}
      </span>
    )
  }

  return (
    <a href={address} title={address} target="_blank" rel="noopener noreferrer" className={`${className} text-brand underline`}>
      {address}
    </a>
  )
}

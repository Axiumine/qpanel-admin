import { useId, useState } from 'react'
import { useClient } from 'urql'

import { CTX_ADMIN_RESOURCE } from '@/api/endpoints'
import { GeoRegionSearchDocument } from '@/api/operations/adminResource/geoRegionSearch'
import { IconButton } from '@/components/ui/IconButton'
import { IconSearch, IconX } from '@/components/ui/icons'
import { GEO_SEARCH_EMPTY, geoSearchFailure } from '@/datacenters/messages'
import { GEO_SEARCH_MAX, type GeoRegion } from '@/datacenters/schemas'
import { coordinatesOf } from '@/lib/format'
import { useErrorToast } from '@/lib/useErrorToast'

export interface GeoRegionFieldProps {
  value: GeoRegion | null
  onChange: (value: GeoRegion | null) => void
}

/**
 * A datacenter's place in the world: a search of OpenStreetMap and the place chosen from its answer.
 *
 * ⚠️ It searches on its button or on Enter, never while typing: OpenStreetMap's usage policy forbids the latter. The field sits inside
 * the datacenter form and is no form of its own, so Enter here must not save the datacenter.
 */
export const GeoRegionField = ({ value, onChange }: GeoRegionFieldProps) => {
  const id = useId()
  const hintId = `${id}-hint`
  const client = useClient()
  const [text, setText] = useState('')
  const [places, setPlaces] = useState<readonly GeoRegion[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const report = useErrorToast()

  const search = async () => {
    const query = text.trim()

    if (query === '' || searching) return

    setSearching(true)
    setMessage(null)
    setPlaces([])
    report(null)
    const result = await client
      .query(GeoRegionSearchDocument, { query }, { ...CTX_ADMIN_RESOURCE, requestPolicy: 'network-only' })
      .toPromise()
    setSearching(false)
    const found = result.data?.geoRegionSearch

    if (found === undefined) {
      report(geoSearchFailure(result.error))
      return
    }

    setPlaces(found)
    setMessage(found.length === 0 ? GEO_SEARCH_EMPTY : null)
  }

  const choose = ({ name, latitude, longitude }: GeoRegion) => {
    onChange({ name, latitude, longitude })
    setPlaces([])
    setText('')
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="text-sm font-medium">
          GEO Region
        </label>
        <div className="flex items-center gap-2">
          <input
            id={id}
            type="search"
            autoComplete="off"
            maxLength={GEO_SEARCH_MAX}
            value={text}
            aria-describedby={hintId}
            onChange={(event) => {
              setText(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter') return

              event.preventDefault()
              void search()
            }}
            className="min-w-0 flex-1 rounded-box border border-line bg-surface px-3 py-2 text-sm"
          />
          <IconButton label="Search GEO Region" disabled={searching} onClick={() => void search()}>
            <IconSearch />
          </IconButton>
        </div>
        <p id={hintId} className="text-xs text-ink-muted">
          A town or an address, searched on OpenStreetMap. It places the datacenter on the map.
        </p>
      </div>

      {message === null ? null : (
        <p role="status" className="text-xs">
          {message}
        </p>
      )}

      {places.length === 0 ? null : (
        <div className="flex flex-col gap-1">
          <ul aria-label="Places found" className="flex flex-col divide-y divide-line rounded-box border border-line">
            {places.map((place) => (
              <li key={`${place.name} ${coordinatesOf(place)}`}>
                <button
                  type="button"
                  className="w-full cursor-pointer px-3 py-2 text-left text-sm hover:bg-canvas"
                  onClick={() => {
                    choose(place)
                  }}
                >
                  {place.name}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-muted">Search results © OpenStreetMap contributors</p>
        </div>
      )}

      {value === null ? null : (
        <div className="flex items-center justify-between gap-2 rounded-box border border-line bg-canvas px-3 py-2">
          <p className="text-sm break-words">
            {value.name} <span className="text-ink-muted">({coordinatesOf(value)})</span>
          </p>
          <IconButton
            label="Remove GEO Region"
            onClick={() => {
              onChange(null)
            }}
          >
            <IconX />
          </IconButton>
        </div>
      )}
    </div>
  )
}

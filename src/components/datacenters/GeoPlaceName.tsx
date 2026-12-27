import { lazy, Suspense } from 'react'

/** Loaded when first shown, with the borders of the world it tells a country from. */
const CountryFlag = lazy(async () => ({ default: (await import('@/components/datacenters/CountryFlag')).CountryFlag }))

/** A GEO Region: its name after the flag of the country its point is in. */
export const GeoPlaceName = ({ place }: { place: { name: string; latitude: number; longitude: number } }) => (
  <span className="flow-root">
    <Suspense fallback={null}>
      <CountryFlag latitude={place.latitude} longitude={place.longitude} />
    </Suspense>
    {place.name}
  </span>
)

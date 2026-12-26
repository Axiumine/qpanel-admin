import { flagAt } from '@/datacenters/countryFlags'

/**
 * The flag of the country at these coordinates, as tall as two lines of the text that flows around it. Its own module, loaded when
 * first shown: the borders of the world are large. Put it in a `flow-root` box, which holds the float.
 */
export const CountryFlag = ({ latitude, longitude }: { latitude: number; longitude: number }) => {
  const flag = flagAt(latitude, longitude)

  return flag === undefined ? null : (
    <img
      src={flag.src}
      alt={`Flag of ${flag.country}`}
      title={flag.country}
      className="float-left mr-2 aspect-4/3 h-[2lh] object-cover"
    />
  )
}

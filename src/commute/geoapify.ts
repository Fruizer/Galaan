import type { Coordinate, Journey, Place, RouteGeometry } from './types'

const apiKey = import.meta.env.VITE_GEOAPIFY_API_KEY?.trim()
export const hasGeoapifyKey = Boolean(apiKey)
const searchCache = new Map<string, Place[]>()

async function request(path: string, parameters: Record<string, string>, signal: AbortSignal) {
  if (!apiKey) throw new Error('Address search is not configured. Add VITE_GEOAPIFY_API_KEY to .env.local, then restart the beta.')
  const query = new URLSearchParams({ ...parameters, apiKey })
  let response: Response
  try {
    response = await fetch(`https://api.geoapify.com/v1/${path}?${query}`, { signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]), referrerPolicy: 'strict-origin-when-cross-origin' })
  } catch (error) {
    if (signal.aborted) throw error
    throw new Error('Couldn’t reach the location service. Check your connection and try again.')
  }
  if (response.status === 429) throw new Error('The location service is busy or its daily allowance is used up. Please try again later.')
  if (response.status === 401 || response.status === 403) throw new Error('The location service rejected this key or website. Check the Geoapify key restrictions.')
  if (!response.ok) throw new Error('The location service couldn’t complete that request. Try a nearby landmark or adjust your pin.')
  return response.json()
}

export async function searchPlaces(text: string, signal: AbortSignal): Promise<Place[]> {
  const normalized = text.trim()
  if (normalized.length < 3) return []
  const cacheKey = normalized.toLocaleLowerCase()
  if (searchCache.has(cacheKey)) return searchCache.get(cacheKey)!
  const result = await request('geocode/autocomplete', {
    text: normalized, filter: 'countrycode:ph', bias: 'proximity:121.055,14.623', limit: '5', lang: 'en',
  }, signal)
  const places: Place[] = (result.features ?? []).flatMap((feature: { properties: Record<string, string | number>; geometry?: { coordinates: number[] } }) => {
    const p = feature.properties
    const coordinate = feature.geometry?.coordinates
    if (!coordinate || !Number.isFinite(coordinate[0]) || !Number.isFinite(coordinate[1])) return []
    return [{ id: String(p.place_id ?? coordinate.join(',')), name: String(p.name ?? p.address_line1 ?? p.formatted), address: String(p.formatted ?? ''), coordinate: [coordinate[0], coordinate[1]] as Coordinate }]
  })
  if (searchCache.size >= 30) searchCache.delete(searchCache.keys().next().value!)
  searchCache.set(cacheKey, places)
  return places
}

export async function walkingJourney(from: Place, to: Place, signal: AbortSignal): Promise<Journey> {
  const result = await request('routing', {
    waypoints: `${from.coordinate[1]},${from.coordinate[0]}|${to.coordinate[1]},${to.coordinate[0]}`,
    mode: 'walk', lang: 'en', units: 'metric',
  }, signal)
  const feature = result.features?.[0]
  if (!feature?.geometry || !['LineString', 'MultiLineString'].includes(feature.geometry.type)) throw new Error('No walking path was found. Move the pins to nearby public streets and try again.')
  const properties = feature.properties ?? {}
  const steps: Journey['steps'] = []
  for (const leg of properties.legs ?? []) {
    for (const step of leg.steps ?? []) {
      if (step.instruction?.text) steps.push({ kind: 'walk', title: step.instruction.text, description: step.distance ? `${Math.round(step.distance)} m` : '' })
    }
  }
  return {
    id: 'walk', title: 'Walk all the way', subtitle: 'Walking only · no transit included', kind: 'walk', status: 'Estimated walking route',
    complete: true, fare: 'No transit fare', duration: Number(properties.time) || undefined, distance: Number(properties.distance) || undefined,
    geometry: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { mode: 'walk', alignment: 'routed' }, geometry: feature.geometry }] } as RouteGeometry,
    geometryLabel: 'Walking path · estimated from mapped streets',
    steps: [
      { kind: 'walk', title: `Start at ${from.name}`, description: 'Check the pin is on an accessible entrance or public sidewalk. The service may snap pins to nearby paths.' },
      ...steps,
      { kind: 'arrival', title: `Arrive near ${to.name}`, description: 'Check the venue entrance and opening hours. Mapped paths may not reflect gates, closures or sidewalk conditions.' },
    ],
    sources: [{ title: 'Walking route: Geoapify / OpenStreetMap', url: 'https://www.geoapify.com/routing-api/' }],
  }
}

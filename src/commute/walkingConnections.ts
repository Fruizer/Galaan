import type { Coordinate, Journey, Place, RouteGeometry, WalkAnchor } from './types'
import { distanceMetres } from './geography.ts'

export type WalkRequest = { step: number; from: WalkAnchor; to: WalkAnchor }
export type WalkRouter = (from: Place, to: Place, signal: AbortSignal) => Promise<Journey>
const pin = (place: Place): WalkAnchor => ({ coordinate: place.coordinate, label: place.name, source: 'Selected place; check its public entrance' })
const isRide = (step: Journey['steps'][number]) => !['walk', 'arrival'].includes(step.kind)

// Resolve only the immediately adjacent rides. Never skip an unknown ride and
// accidentally draw a walk across its missing transit section.
export function connectionRequests(journey: Journey, from: Place, to: Place): WalkRequest[] {
  return journey.steps.flatMap((step, index) => {
    if (!['walk', 'arrival'].includes(step.kind)) return []
    const previous = journey.steps.slice(0, index).findLast(isRide)
    const next = journey.steps.slice(index + 1).find(isRide)
    const a = previous ? previous.alighting : pin(from)
    const b = next ? next.boarding : pin(to)
    if (!a || !b || (step.kind === 'arrival' && journey.steps[index - 1]?.kind === 'walk')) return []
    const distance = distanceMetres(a.coordinate, b.coordinate)
    return distance >= 15 && distance <= 3000 ? [{ step: index, from: a, to: b }] : []
  })
}

function endpoints(geometry: RouteGeometry): [Coordinate, Coordinate] | null {
  const lines = geometry.features.flatMap((f) => f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)
  const first = lines[0]?.[0], last = lines.at(-1)?.at(-1)
  return first && last ? [first as Coordinate, last as Coordinate] : null
}

export async function withWalkingConnections(journey: Journey, from: Place, to: Place, signal: AbortSignal, route: WalkRouter): Promise<Journey> {
  const requests = connectionRequests(journey, from, to)
  const results: { step: number; path: Journey; request: WalkRequest }[] = []
  let cursor = 0
  async function worker() {
    while (cursor < requests.length && !signal.aborted) {
      const request = requests[cursor++]
      try {
        const asPlace = (anchor: WalkAnchor): Place => ({ id: anchor.coordinate.join(','), name: anchor.label, address: anchor.source, coordinate: anchor.coordinate })
        const path = await route(asPlace(request.from), asPlace(request.to), signal)
        const ends = path.geometry && endpoints(path.geometry)
        // Large provider snaps and very circuitous access should be checked,
        // not silently displayed as an entrance-to-platform connection.
        const direct = distanceMetres(request.from.coordinate, request.to.coordinate)
        if (ends && distanceMetres(ends[0], request.from.coordinate) <= 90 && distanceMetres(ends[1], request.to.coordinate) <= 90 && path.distance && path.distance <= Math.max(800, direct * 3.5) && !signal.aborted) results.push({ step: request.step, path, request })
      } catch { /* Retain the ride and its explicit unverified walk on failure. */ }
    }
  }
  await Promise.all([worker(), worker()])
  if (signal.aborted) throw new DOMException('Walking request cancelled', 'AbortError')
  const features: RouteGeometry['features'] = results.flatMap(({ path, step, request }) => path.geometry!.features.map((feature) => ({ ...feature, properties: { ...feature.properties, mode: 'walk', alignment: 'routed', connection_step: step, source: 'https://www.geoapify.com/routing-api/', from_reference: request.from.label, to_reference: request.to.label } })))
  const total = journey.steps.filter((step) => step.kind === 'walk' || step.kind === 'arrival').length
  const geometry: RouteGeometry = { type: 'FeatureCollection', features: [...(journey.geometry?.features ?? []), ...features] }
  const steps = journey.steps.map((step, index) => {
    const result = results.find((r) => r.step === index)
    if (!result) return step
    const { path, request } = result
    return { ...step, description: `${step.description} Estimated walk: ${Math.round(path.distance!)} m · about ${Math.ceil((path.duration ?? path.distance! / 1.2) / 60)} min.`, caution: `${request.from.areaOnly || request.to.areaOnly ? 'Walk reaches a route-area reference, not a confirmed loading curb. ' : 'Mapped access references; confirm the station platform and destination entrance. '}Dashed terracotta follows mapped pedestrian routing; snapped endpoints may leave a short gap. Check crossings, closures and access locally.` }
  })
  const rideFeatures = journey.geometry?.features ?? []
  const approximate = rideFeatures.some((f) => f.properties?.alignment === 'estimated')
  const missingRide = !rideFeatures.length || journey.pathCoverage === 'partial'
  const labels = [rideFeatures.length ? 'Green: ride' : 'Ride path not mapped', ...(approximate ? ['long green dashes: approximate corridor'] : []), results.length ? 'terracotta dashes: walking' : 'walking path unavailable', ...(missingRide ? ['some ride sections missing'] : []), ...(results.length < total ? ['some walks unavailable'] : [])]
  return { ...journey, steps, geometry, walking: { mapped: results.length, total, distance: results.reduce((s, r) => s + (r.path.distance ?? 0), 0), duration: results.reduce((s, r) => s + (r.path.duration ?? 0), 0) }, geometryLabel: labels.join(' · '), sources: [...journey.sources, ...(features.length ? [{ title: 'Estimated pedestrian connections: Geoapify / OpenStreetMap', url: 'https://www.geoapify.com/routing-api/' }] : [])] }
}

import { distanceMetres } from './geography.ts'
import { roadPath } from './pathGeometry.ts'
import { roadCheckedOn, roadEvidence, roadHubs, roadServices } from './roadNetworkData.ts'
import type { RoadDirection, RoadHub, RoadService } from './roadNetworkData'
import type { Journey, JourneyStep, Place, TransitVehicle, WalkAnchor } from './types'

export const vehicleNames: Record<TransitVehicle, string> = { rail: 'LRT-2', jeep: 'Jeep', 'modern-jeep': 'Modern jeep', uv: 'UV Express', bus: 'Bus', 'e-trike': 'E-trike' }
const hubs = new Map(roadHubs.map((hub) => [hub.id, hub]))
type Leg = { service: RoadService; direction: RoadDirection; from: RoadHub; to: RoadHub }

// Match the closest supported area only. Never choose a city centroid from its
// name or widen a radius until something matches. A/B remain the user's pins.
export function matchRoadHub(place: Place): RoadHub | null {
  const candidates = roadHubs.map((hub) => ({ hub, distance: Math.min(...hub.anchors.map((anchor) => distanceMetres(anchor, place.coordinate))) }))
    .filter(({ hub, distance }) => distance <= hub.radius && (!hub.bounds || (place.coordinate[0] >= hub.bounds[0] && place.coordinate[1] >= hub.bounds[1] && place.coordinate[0] <= hub.bounds[2] && place.coordinate[1] <= hub.bounds[3]))).sort((a, b) => a.distance - b.distance)
  return candidates[0]?.hub ?? null
}

function legsBetween(from: RoadHub, to: RoadHub): Leg[] {
  if (from.id === to.id) return []
  return roadServices.flatMap((service) => service.directions.flatMap((direction) => {
    const start = direction.stops.indexOf(from.id), end = direction.stops.indexOf(to.id)
    return start >= 0 && end > start ? [{ service, direction, from, to }] : []
  }))
}

function accessHubs(place: Place, primary: RoadHub): RoadHub[] {
  // Explicit neighboring public access areas only, with a bounded approach.
  // A nearby service may be useful without pretending it enters Odelco.
  return [primary, ...(primary.walkAccessHubs ?? []).flatMap((id) => {
    const hub = hubs.get(id)
    return hub?.walkReference && distanceMetres(place.coordinate, hub.walkReference.coordinate) <= 1000 ? [hub] : []
  })]
}

function rideStep(leg: Leg): JourneyStep {
  const { service, direction, from, to } = leg
  const fromTerminus = direction.stops[0] === from.id
  const drop = direction.stops.at(-1) === to.id ? direction.drop : `${to.access} Confirm the permitted stop for this intermediate destination before boarding; the vehicle continues beyond it.`
  return {
    kind: service.mode, title: `${vehicleNames[service.mode]}: look for “${direction.signboard}”`,
    description: `${fromTerminus ? direction.board : `${from.access} Look for “${direction.signboard}” and confirm that this specific service accepts passengers here and continues to ${to.name}.`} Get off near ${to.name}: ${drop}`,
    caution: service.id === 'morayta-divisoria-jeep' ? 'Published traditional-jeep minimum reference: ₱14 regular / ₱11.25 eligible discounted for the first 4 km, effective 28 Sep 2026. This trip’s authorized stop-pair fare is not verified; check the vehicle’s posted matrix. Boarding landmarks are rider reports, not an operator-confirmed curb.' : service.id === 'cubao-morayta-espana' ? 'The dashed line is an approximate shared-street corridor, not a direction-checked jeep trace or turn-by-turn route. Curbs, one-way approaches and local turns can differ. Confirm the route and loading point with the driver.' : service.mode === 'uv' ? 'UV departures and the destination branch must be confirmed with the dispatcher. The return queue and intermediate stops may differ; fare is not yet confirmed.' : service.mode === 'bus' && service.id.startsWith('qcity-route-') ? 'Confirm current operation, loading bay and QCitizen ID / passenger requirements. No eligibility, free ride or departure is guaranteed.' : 'Confirm the route variant, legal loading/unloading point and posted fare before boarding. No live service or waiting-time check.',
  }
}

function asJourney(legs: Leg[], from: Place, to: Place): Journey {
  const first = legs[0], last = legs.at(-1)!, transfer = legs.length > 1
  const vehicles = [...new Set(legs.map((leg) => leg.service.mode))]
  const evidence = [...new Set(legs.flatMap((leg) => leg.service.evidence))]
  const paths = legs.map((leg) => roadPath(leg.service.id, leg.direction, leg.from, leg.to))
  const features = paths.flat(), hasApproximation = features.some((feature) => feature.properties?.alignment === 'estimated')
  const partialPath = paths.some((parts) => !parts.length) || features.some((feature) => feature.properties?.source_gap)
  const steps: JourneyStep[] = [{ kind: 'walk', title: `Reach the loading area in ${first.from.name}`, description: first.from.access, caution: 'Your pin is matched to a nearby area, not a checked boarding bay. The access walk is not mapped or timed.' }]
  legs.forEach((leg, index) => {
    if (index) steps.push({
      kind: 'walk', title: `Change rides in ${leg.from.name} · separate loading areas`,
      description: `Ask the first driver for the permitted stop nearest your next loading area, then follow public sidewalks and designated crossings. Next: ${leg.direction.board}`,
      caution: leg.from.id === 'cubao' ? 'Cubao is a transfer area, not one shared terminal. The Aurora / West Point queues, Times Square modern terminal and 15th Avenue bus drop-off are separate. The walking connection is not yet checked; confirm it locally before taking this option.' : `${leg.from.access} The walking connection and current bays are not checked; ask the attendant before relying on this transfer.`,
    })
    const path = paths[index]
    const edgeAnchor = (end: boolean): WalkAnchor | undefined => {
      const feature = end ? path.at(-1) : path[0]
      // A separately sourced public road approach can support an access walk
      // even when the ride trace is unknown. Never substitute a hub centroid.
      if (!feature || feature.geometry.type !== 'LineString') return (end ? leg.to : leg.from).walkReference
      const coordinate = (end ? feature.geometry.coordinates.at(-1) : feature.geometry.coordinates[0]) as [number, number]
      return { coordinate, label: `${end ? leg.to.name : leg.from.name} route-area approach`, source: String(feature.properties?.source ?? 'Mapped route corridor'), areaOnly: true }
    }
    steps.push({ ...rideStep(leg), boarding: edgeAnchor(false), alighting: edgeAnchor(true) })
  })
  steps.push({ kind: 'arrival', title: `Check the final walk to ${to.name}`, description: last.to.access, caution: 'The driver must confirm a permitted drop-off. Your destination pin may require a further walk; no entrance, crossing or door-to-door connection is certified.' })
  return {
    id: legs.length === 1 && first.service.id === 'sm-marikina-cubao-jeep' ? first.service.id : `road:${legs.map((leg) => `${leg.service.id}:${leg.from.id}:${leg.to.id}`).join('+')}`,
    title: transfer ? `${vehicles.map((mode) => vehicleNames[mode]).join(' + ')} via ${first.to.name} · ${legs.map((leg) => leg.service.via).join(' / ')}` : `${first.service.name} · ${first.service.via}`,
    subtitle: `${first.from.name} → ${transfer ? `${first.to.name} → ` : ''}${last.to.name} · ${transfer ? '2 rides' : '1 ride'} + walk`,
    kind: 'transit', vehicle: vehicles[0], vehicles, routeLabels: legs.map((leg) => leg.service.id === 'bgc-east-express' ? 'BGC Bus' : vehicleNames[leg.service.mode]), complete: false,
    status: first.service.mode === 'uv' || last.service.mode === 'uv' ? 'Listed service · confirm queue and availability' : 'Reported route · confirm loading point',
    fare: first.service.id.startsWith('qcity-route-') && !transfer ? 'QCity lists free rides · confirm QCitizen ID / eligibility' : `${vehicles.map((mode) => vehicleNames[mode]).join(' + ')} fare not yet confirmed`,
    geometry: features.length ? { type: 'FeatureCollection', features } : undefined,
    pathCoverage: partialPath ? 'partial' : hasApproximation ? 'approximate' : 'mapped',
    geometryLabel: !features.length ? 'Directions only · this ride path is not mapped yet' : partialPath ? (hasApproximation ? 'Partial path · dashed: approximate corridor · missing rides and walks not drawn' : 'Some ride sections shown · gaps and walks not drawn') : hasApproximation ? 'Dashed: approximate street corridor · not turn-by-turn directions' : 'Mapped ride section · access and transfer walks not drawn',
    steps, sources: evidence.map((id) => roadEvidence[id]),
    evidenceNote: `${legs.map((leg) => `Evidence reviewed ${leg.service.checkedOn ?? roadCheckedOn}: ${leg.service.note}`).join(' ')} Origin: ${from.name}. No physical route check, total fare or travel-time claim.`,
  }
}

export function roadJourneys(from: Place, to: Place): Journey[] {
  const start = matchRoadHub(from), end = matchRoadHub(to)
  if (!start || !end || start.id === end.id) return []
  const starts = accessHubs(from, start), ends = accessHubs(to, end)
  const direct = starts.flatMap((a) => ends.flatMap((b) => legsBetween(a, b).map((leg) => [leg])))
  // At most one transfer, through a small allowlist of researched corridors.
  // No unrestricted graph search or nearby-neighbourhood detours.
  const connections: Leg[][] = []
  const pair = new Set([start.id, end.id])
  const transferIds = [
    ...(pair.has('morayta') || pair.has('fairview') || pair.has('nova-bayan') || pair.has('welcome') ? ['cubao'] : []),
    ...((pair.has('fairview') || pair.has('welcome')) && pair.has('binondo') ? ['morayta'] : []),
    ...(pair.has('welcome') && ['holy-cross', 'sm-novaliches', 'nova-bayan', 'quirino-mindanao'].some((id) => pair.has(id)) ? ['north-edsa'] : []),
    ...(pair.has('sm-novaliches') && pair.has('cubao') ? ['qc-hall'] : []),
    ...(pair.has('north-edsa') && (pair.has('holy-cross') || pair.has('sm-novaliches')) ? ['quirino-mindanao'] : []),
  ]
  // Keep the specifically researched two-jeep alternative alongside the direct
  // Holy Cross / SM Novaliches bus and UV; do not enable arbitrary detours.
  const northJeepAlternative = pair.has('north-edsa') && (pair.has('holy-cross') || pair.has('sm-novaliches'))
  if (!direct.length || northJeepAlternative) for (const transferId of transferIds) {
    if (pair.has(transferId)) continue
    const interchange = hubs.get(transferId)!
    const directDistance = distanceMetres(start.anchors[0], end.anchors[0])
    const viaDistance = distanceMetres(start.anchors[0], interchange.anchors[0]) + distanceMetres(interchange.anchors[0], end.anchors[0])
    if (viaDistance <= directDistance * 1.6) {
      for (const inbound of starts.flatMap((hub) => legsBetween(hub, interchange))) for (const outbound of ends.flatMap((hub) => legsBetween(interchange, hub))) {
        if (inbound.service.id !== outbound.service.id) connections.push([inbound, outbound])
      }
    }
  }
  // Prefer one variant per combination of modes before showing more variants.
  // Keep the full evidence internally while limiting the visible option count.
  const accessDistance = (legs: Leg[]) => distanceMetres(from.coordinate, legs[0].from.walkReference?.coordinate ?? legs[0].from.anchors[0]) + distanceMetres(to.coordinate, legs.at(-1)!.to.walkReference?.coordinate ?? legs.at(-1)!.to.anchors[0])
  const serviceVariants = new Set<string>()
  const straight = distanceMetres(from.coordinate, to.coordinate)
  const candidates = [...direct, ...connections].filter((legs) => straight >= 1500 || accessDistance(legs) < straight).sort((a, b) => a.length - b.length || accessDistance(a) - accessDistance(b)).filter((legs) => {
    // One choice per actual service sequence, using the nearer public approach.
    // This is an access-distance preference, not a fastest-trip claim.
    const key = legs.map((leg) => `${leg.service.id}:${leg.direction.stops.join('>')}`).join('+')
    if (serviceVariants.has(key)) return false
    serviceVariants.add(key); return true
  })
  const seen = new Set<string>(), primary: Leg[][] = [], variants: Leg[][] = []
  const distinctConnections = new Set<string>()
  for (const legs of candidates) {
    const key = legs.map((leg) => leg.service.mode).join('+')
    if (legs.length > 1) {
      const variant = legs.map((leg) => `${leg.from.id}:${leg.to.id}:${leg.service.via}`).join('+')
      const signature = `${key}:${variant}`
      if (distinctConnections.has(signature)) continue
      distinctConnections.add(signature)
    }
    if (seen.has(key)) variants.push(legs)
    else { seen.add(key); primary.push(legs) }
  }
  return [...primary, ...variants].slice(0, 6).map((legs) => asJourney(legs, from, to))
}

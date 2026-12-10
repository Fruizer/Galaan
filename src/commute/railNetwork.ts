import { railAccess } from './railAccess.ts'
import network from './data/lrt2-network.json' with { type: 'json' }
import { distanceMetres } from './geography.ts'
import type { Coordinate, Journey, Place, RouteGeometry } from './types'

type Station = { id: string; name: string; sequence: number; coordinate: Coordinate }
const stations = network.stations as Station[]

function nearbyStation(place: Place) {
  let result: Station | undefined
  let bestDistance = 1000
  for (const station of stations) {
    const distance = distanceMetres(place.coordinate, station.coordinate)
    if (distance < bestDistance) { result = station; bestDistance = distance }
  }
  return result
}

/** Match the mapped rail network, not exact venue names or one hard-coded OD pair.
 * Access is a proximity candidate only: no walk is routed to a rail-stop node.
 */
export function lrt2Journey(from: Place, to: Place): Journey | null {
  const start = nearbyStation(from), end = nearbyStation(to)
  if (!start || !end || start.id === end.id) return null
  const direction = Math.sign(end.sequence - start.sequence)
  const ordered = stations.filter((station) => station.sequence >= Math.min(start.sequence, end.sequence) && station.sequence <= Math.max(start.sequence, end.sequence)).sort((a, b) => direction * (a.sequence - b.sequence))
  const features: RouteGeometry['features'] = []
  for (let index = 0; index < ordered.length - 1; index++) {
    const edge = network.edges.find((edge) => edge.from === ordered[index].id && edge.to === ordered[index + 1].id)
    // Never bridge missing source geometry with an invented straight line.
    if (!edge) return null
    features.push({ type: 'Feature', properties: { source: `https://www.openstreetmap.org/relation/${edge.relation}`, checked_on: network.checked_on }, geometry: { type: 'LineString', coordinates: edge.coordinates } })
  }
  const stationNames = ordered.map((station) => station.name)
  const stops = ordered.length - 1
  // Only explicitly inspected cells from LRTA Annex A, effective 23 Mar 2026.
  // All other station pairs stay unknown until their matrix cells are reviewed.
  const pair = [start.id, end.id].sort().join('|')
  const checkedFares: Record<string, { stored: string; single: string }> = {
    'lrt2-08|lrt2-10': { stored: '8', single: '10' },
    'lrt2-08|lrt2-11': { stored: '9.50', single: '10' },
  }
  const fare = checkedFares[pair]
  const smMarikinaStart = distanceMetres(from.coordinate, [121.0840561, 14.6258682]) <= 550 && start.id === 'lrt2-11'
  const expoEnd = distanceMetres(to.coordinate, [121.0567009, 14.6222763]) <= 250 && end.id === 'lrt2-08'
  const directionLabel = direction > 0 ? 'Antipolo-bound' : 'Recto-bound'
  const relation = direction > 0 ? 8000264 : 110410
  const evidenceNote = 'Official LRT-2 station order and mapped rail sections were reviewed on 9 Dec 2026. Station matching uses proximity within 1 km, not checked entrance access. This does not check opening hours, live departures, accessible crossings or the full trip fare.'
  return {
    id: `lrt2-${start.id}-${end.id}`, title: `LRT-2 from ${start.name === 'Araneta Center-Cubao' ? 'Cubao' : start.name}`, kind: 'transit', vehicle: 'rail', complete: false,
    subtitle: `${start.name} → ${end.name} · ${stops} ${stops === 1 ? 'stop' : 'stops'}`,
    status: 'Rail route matched · access needs checking', fare: fare ? `LRT-2: ₱${fare.stored} beep / ₱${fare.single} single` : 'LRT-2 fare not yet confirmed for this station pair',
    geometry: { type: 'FeatureCollection', features }, geometryLabel: 'Mapped LRT-2 track · first and last walks not drawn', evidenceNote,
    steps: [
      { kind: 'walk', title: smMarikinaStart ? 'From SM Marikina, find the Santolan station walkway' : `Reach LRT-2 ${start.name}`,
        description: smMarikinaStart ? 'SM Prime documents an elevated pedestrian connection between SM City Marikina and LRT-2 Santolan. Follow the mall’s station-access signs and check with security which connection is open.' : `${start.name} is the nearest mapped LRT-2 station to your starting pin within our 1 km matching radius. Find its public entrance before travelling.`,
        caution: 'The station marker is a train reference, not an entrance. This beta has not checked the exact access path, opening hours, lifts or gates; no street-level shortcut is implied.' },
      { kind: 'rail', boarding: railAccess(start.id, from.coordinate), alighting: railAccess(end.id, to.coordinate), title: `Take a ${directionLabel} train`, description: `Board at ${start.name}. ${stops > 1 ? `Pass ${stationNames.slice(1, -1).join(', ')}. ` : ''}Get off at ${end.name} after ${stops} ${stops === 1 ? 'stop' : 'stops'}.`, caution: 'Check station operating hours and the fare before boarding. This is a station-sequence match, not a live service or departure check.' },
      { kind: 'walk', title: expoEnd ? 'Walk toward Cubao Expo on General Romulo Avenue' : `Continue from ${end.name} to ${to.name}`,
        description: expoEnd ? 'Cubao Expo is on General Romulo Avenue, within the Cubao area. Confirm the open station exit, use pedestrian crossings, and check the Expo entrance pin.' : 'Find an open station exit and the correct pedestrian approach to your destination.',
        caution: 'The final walking route is not yet checked or drawn. Do not follow the rail line as a walking path. Walking-only directions are a separate option, not the access legs of this train trip.' },
    ],
    sources: [
      { title: 'Official LRT-2 station order: LRTA', url: 'https://www.lrta.gov.ph/railway-operations/' },
      { title: 'Direction-specific track reference: OpenStreetMap', url: `https://www.openstreetmap.org/relation/${relation}` },
      ...(smMarikinaStart ? [{ title: 'SM Prime: SM Marikina–Santolan pedestrian connection (historical; current access needs checking)', url: 'https://www.smprime.com/latest_news/marikina-gets-its-own-sm-outlet/' }] : []),
      ...(expoEnd ? [{ title: 'Cubao Expo address and access guide: Globe', url: 'https://www.globe.com.ph/blog/cubao-expo-guide' }] : []),
      ...(fare ? [{ title: 'Published discounted fare matrix (PDF, page 10; card purchase excluded)', url: 'https://www.lrta.gov.ph/wp-content/uploads/2026/03/Citizens-Charter-Handbook-2026-2nd-Edition.pdf#page=10' }] : []),
    ],
  }
}

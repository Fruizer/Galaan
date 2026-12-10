import { railAccess } from './railAccess.ts'
import network from './data/metro-rail-network.json' with { type: 'json' }
import { distanceMetres } from './geography.ts'
import type { Coordinate, Journey, JourneyStep, Place, RouteGeometry } from './types'

type Station = { id: string; line: string; sequence: number; name: string; coordinate: Coordinate }
const stations = network.stations as Station[]
const lineNames: Record<string, string> = { lrt1: 'LRT-1', lrt2: 'LRT-2', mrt3: 'MRT-3' }
const directions: Record<string, [string, string]> = { lrt1: ['Dr. Santos', 'Fernando Poe Jr.'], lrt2: ['Antipolo', 'Recto'], mrt3: ['Taft Avenue', 'North Avenue'] }
const interchanges = [
  ['lrt2-01', 'lrt1-10', 'Recto ↔ Doroteo Jose', 'Exit the paid area and follow the signed connecting walkway. Buy or tap for a separate fare on the next line.'],
  ['lrt2-08', 'mrt3-04', 'Cubao: LRT-2 ↔ MRT-3', 'These are separate stations. Follow the signed public / mall pedestrian connection between Gateway and the MRT. Mall access and opening hours can change.'],
  ['lrt1-19', 'mrt3-13', 'EDSA ↔ Taft Avenue', 'Exit the paid area and follow the signed pedestrian connection between LRT-1 EDSA and MRT-3 Taft Avenue. The lines charge separately.'],
]
type Ride = { start: Station; end: Station; geometry: RouteGeometry; names: string[]; length: number }

function nearby(place: Place): Station[] {
  return ['lrt1', 'lrt2', 'mrt3'].flatMap((line) => {
    const match = stations.filter((station) => station.line === line).map((station) => ({ station, distance: distanceMetres(place.coordinate, station.coordinate) })).sort((a, b) => a.distance - b.distance)[0]
    return match && match.distance <= 1400 ? [match.station] : []
  })
}
function ride(start: Station, end: Station): Ride | null {
  if (start.line !== end.line || start.id === end.id) return null
  const sign = Math.sign(end.sequence - start.sequence)
  const ordered = stations.filter((station) => station.line === start.line && station.sequence >= Math.min(start.sequence, end.sequence) && station.sequence <= Math.max(start.sequence, end.sequence)).sort((a, b) => sign * (a.sequence - b.sequence))
  const features: RouteGeometry['features'] = []
  let length = 0
  for (let index = 0; index < ordered.length - 1; index++) {
    const edge = network.edges.find((edge) => edge.from_id === ordered[index].id && edge.to_id === ordered[index + 1].id)
    if (!edge) return null
    features.push({ type: 'Feature', properties: { source: `https://www.openstreetmap.org/relation/${edge.relation}`, line: start.line, alignment: 'mapped' }, geometry: { type: 'LineString', coordinates: edge.coordinates } })
    for (let i = 1; i < edge.coordinates.length; i++) length += distanceMetres(edge.coordinates[i - 1] as Coordinate, edge.coordinates[i] as Coordinate)
  }
  return { start, end, geometry: { type: 'FeatureCollection', features }, names: ordered.map((station) => station.name), length }
}

export function metroRailJourneys(from: Place, to: Place): Journey[] {
  const straight = distanceMetres(from.coordinate, to.coordinate)
  if (straight < 900) return []
  const candidates: { rides: Ride[]; transfer?: string[]; score: number }[] = []
  for (const start of nearby(from)) for (const end of nearby(to)) {
    const access = distanceMetres(from.coordinate, start.coordinate) + distanceMetres(to.coordinate, end.coordinate)
    const direct = ride(start, end)
    if (direct) candidates.push({ rides: [direct], score: direct.length + access * 3 })
    if (start.line === end.line) continue
    for (const interchange of interchanges) {
      let first = stations.find((station) => station.id === interchange[0])!, second = stations.find((station) => station.id === interchange[1])!
      if (first.line !== start.line) [first, second] = [second, first]
      if (first.line !== start.line || second.line !== end.line) continue
      const a = ride(start, first), b = ride(second, end)
      if (a && b) candidates.push({ rides: [a, b], transfer: interchange, score: a.length + b.length + access * 3 + 1500 })
    }
  }
  const seen = new Set<string>()
  const reasonable = candidates.filter(({ rides }) => rides.reduce((sum, part) => sum + part.length, 0) <= straight * 2.5 + 2500)
  const bestScore = Math.min(...reasonable.map((candidate) => candidate.score))
  return reasonable.filter((candidate) => candidate.score <= bestScore * 1.35 + 1200).sort((a, b) => a.score - b.score).filter(({ rides }) => {
    const key = rides.map((part) => part.start.line).join('+')
    if (seen.has(key)) return false
    seen.add(key); return true
  }).slice(0, 2).map(({ rides, transfer }) => {
    const first = rides[0], last = rides.at(-1)!
    const steps: JourneyStep[] = [{ kind: 'walk', title: `Reach ${lineNames[first.start.line]} ${first.start.name}`, description: `Find the public station entrance from ${from.name}. The station reference can be up to 1.4 km away in a straight line; the real walk may be longer.`, caution: 'The map shows train tracks, not a walking route into the station. Check the entrance, pedestrian crossings, lifts and operating hours.' }]
    rides.forEach((part, index) => {
      if (index && transfer) steps.push({ kind: 'walk', title: `Change lines at ${transfer[2]}`, description: transfer[3], caution: 'The transfer walk is not drawn or timed. Station markers are train references, not gate pins.' })
      const stops = part.names.length - 1, direction = directions[part.start.line][part.end.sequence > part.start.sequence ? 0 : 1]
      steps.push({ kind: 'rail', boarding: railAccess(part.start.id, index ? rides[index - 1].end.coordinate : from.coordinate), alighting: railAccess(part.end.id, index < rides.length - 1 ? rides[index + 1].start.coordinate : to.coordinate), title: `${lineNames[part.start.line]} · ${direction}-bound`, description: `Board at ${part.start.name}. ${stops > 1 ? `Pass ${part.names.slice(1, -1).join(', ')}. ` : ''}Get off at ${part.end.name} (${stops} ${stops === 1 ? 'stop' : 'stops'}).`, caution: 'Confirm the current fare and service at the station. No live train departures or operating-hours check.' })
    })
    steps.push({ kind: 'walk', title: `Continue from ${last.end.name} to ${to.name}`, description: 'Use an open public exit and designated crossings. Check your destination entrance on the map; the station does not provide a door-to-door drop-off.', caution: 'The final walk is not drawn or timed. Museum and Intramuros venues have different gates; check the gate you will use.' })
    const names = rides.map((part) => lineNames[part.start.line])
    return { id: `metro:${rides.map((part) => `${part.start.id}-${part.end.id}`).join('+')}`, title: names.join(' + '), routeLabels: names, subtitle: `${first.start.name} → ${last.end.name} · ${rides.length === 1 ? 'direct train' : '1 line change'} + walk`, kind: 'transit', vehicle: 'rail', vehicles: ['rail'], complete: false, status: 'Mapped rail path · check access', fare: rides.length === 1 && first.start.line === 'lrt1' && lrt1Fare(first.start.id, last.end.id) ? lrt1Fare(first.start.id, last.end.id)! : `${names.join(' + ')} fare not yet confirmed for this trip`, geometry: { type: 'FeatureCollection', features: rides.flatMap((part) => part.geometry.features) }, geometryLabel: 'Mapped train tracks · station access and transfer walks not drawn', steps, sources: [
      { title: 'LRMC published fare matrix (inspected D. Jose–Carriedo/Central/UN cells, 9 Dec 2026)', url: 'https://lrmc.ph/our-business-featured/fare-matrix/' },
      { title: 'LRMC official LRT-1 route', url: 'https://lrmc.ph/our-business-featured/train-route/' },
      { title: 'DOTr MRT-3 official system information', url: 'https://www.dotrmrt3.gov.ph/about-us' },
      { title: 'LRTA station interchanges: Cubao and Recto', url: 'https://www.lrta.gov.ph/wp-content/uploads/2025/07/2025.IM_.CDQ_.001-iss.0Rev.0-Section-2-LRTA-Profile-Mandate-Power-and-Functions.pdf' },
      { title: 'Track geometry: OpenStreetMap contributors (ODbL)', url: 'https://www.openstreetmap.org/copyright' },
    ], evidenceNote: '51 station references and 96 direction-specific adjacent track sections; source geometry reviewed 9 Dec 2026. Passenger walks, fares and live operation remain unconfirmed.' } satisfies Journey
  })
}

// Only visually inspected cells in LRMC's currently linked April 2, 2025 matrices.
function lrt1Fare(a: string, b: string): string | undefined {
  const cells: Record<string, number> = { 'lrt1-10|lrt1-11': 17, 'lrt1-10|lrt1-12': 18, 'lrt1-10|lrt1-13': 20 }
  const value = cells[[a,b].sort().join('|')]
  return value ? `LRT-1: ₱${value} beep / ₱20 single · published matrix; card purchase excluded` : undefined
}

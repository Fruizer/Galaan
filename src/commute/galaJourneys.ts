import { distanceMetres } from './geography.ts'
import { metroRailJourneys } from './metroNetwork.ts'
import { roadJourneys } from './roadNetwork.ts'
import type { Journey, Place } from './types'

const cubao: Place = { id: 'connection-cubao', name: 'Cubao', address: 'Interchange area, not a shared boarding bay', coordinate: [121.0527, 14.6215], kind: 'reference' }
const ayala: Place = { id: 'connection-ayala', name: 'MRT Ayala / McKinley Exchange', address: 'Makati · follow signed public station and terminal access', coordinate: [121.0275404, 14.5487554], kind: 'reference' }
const market: Place = { id: 'connection-market', name: 'Market! Market! BGC Bus terminal area', address: 'Taguig · check the current bus bay', coordinate: [121.0559966, 14.5492886], kind: 'reference' }
const gateways: Place[] = [cubao,
  { id: 'connection-masinag', name: 'SM Masinag / Antipolo', address: 'SM north-side area, not a certified bay', coordinate: [121.1204208, 14.6257814], kind: 'reference' },
  { id: 'connection-north', name: 'SM North / North Avenue', address: 'Separate mall terminal and MRT entrance', coordinate: [121.0313177, 14.6570926], kind: 'reference' },
  { id: 'connection-qc-hall', name: 'Quezon City Hall', address: 'QCity interchange area; separate walk toward MRT', coordinate: [121.0500069, 14.6463769], kind: 'reference' },
]
const rides = (journey: Journey) => journey.steps.filter((step) => !['walk', 'arrival'].includes(step.kind)).length

function combine(first: Journey, second: Journey, at: string, from: Place, to: Place): Journey {
  const features = [...(first.geometry?.features ?? []), ...(second.geometry?.features ?? [])]
  const vehicles = [...new Set([...(first.vehicles ?? (first.vehicle ? [first.vehicle] : [])), ...(second.vehicles ?? (second.vehicle ? [second.vehicle] : []))])]
  const firstSteps = first.steps.slice(0, -1), secondSteps = second.steps.slice(1)
  const partial = !first.geometry?.features.length || !second.geometry?.features.length || first.pathCoverage === 'partial' || second.pathCoverage === 'partial'
  const approximate = features.some((feature) => feature.properties?.alignment === 'estimated')
  const sourceMap = new Map([...first.sources, ...second.sources].map((source) => [source.url, source]))
  const routeLabels = [...(first.routeLabels ?? [first.title]), ...(second.routeLabels ?? [second.title])]
  return {
    id: `connect:${first.id}+${second.id}`, title: `${routeLabels.join(' + ')} · via ${at}`, routeLabels, subtitle: `${from.name} → ${at} → ${to.name} · ${rides(first) + rides(second)} rides + walk`, kind: 'transit', vehicle: vehicles[0], vehicles, complete: false,
    status: 'Connected route · check each loading point', fare: 'Full fare not yet confirmed · each service charges separately',
    geometry: features.length ? { type: 'FeatureCollection', features } : undefined, pathCoverage: partial ? 'partial' : approximate ? 'approximate' : 'mapped',
    geometryLabel: partial ? (approximate ? 'Partial path · dashed: approximate corridor · missing rides and walks not drawn' : 'Some ride sections shown · missing rides and walks not drawn') : approximate ? 'Solid: mapped sections · dashed: approximate corridor · walks not drawn' : 'Mapped ride sections · station and terminal walks not drawn',
    steps: [...firstSteps, { kind: 'walk', title: `Change rides in ${at}`, description: at === 'Ayala' ? 'MRT Ayala, One Ayala and the BGC Bus terminal are separate. Use the signed pedestrian connection to McKinley Exchange for the BGC bus, or the signed MRT entrance for the train. Confirm the active bay / entrance.' : at === 'Cubao' ? 'Cubao has separate road terminals and LRT-2 / MRT-3 stations. Ask for a permitted drop-off near your next station or queue, then follow signed public / mall pedestrian paths. Confirm the open entrance.' : at.includes('Masinag') ? 'The SM Masinag e-trike terminal and LRT-2 Antipolo entrance are separate. Confirm the current north-side terminal and follow the signed pedestrian connection. Do not cross Marcos Highway at an unsigned street-level point.' : at === 'Quezon City Hall' ? 'The QCity NHA interchange is not an MRT station. This option includes a separate walk toward the matched MRT entrance, which may be over 1 km. Check the displayed walking distance and access before choosing it.' : 'The SM North UV terminal, Trinoma and MRT North Avenue entrance are separate. Ask for the active queue or open station entrance, and use signed public pedestrian paths.', caution: 'This walking connection is not drawn or timed. No direct vehicle-to-vehicle transfer or barrier-free route is promised.' }, ...secondSteps],
    sources: [...sourceMap.values()], evidenceNote: `Composition of independently supported services, not a checked continuous door-to-door trip. ${first.evidenceNote ?? ''} ${second.evidenceNote ?? ''}`,
  }
}

function oneRideByMode(options: Journey[]): Journey[] {
  const modes = new Set<string>()
  return options.filter((journey) => {
    if (rides(journey) !== 1 || modes.has(journey.vehicle ?? '')) return false
    modes.add(journey.vehicle ?? ''); return true
  }).slice(0, 3)
}

function railConnections(from: Place, to: Place): Journey[] {
  const direct = metroRailJourneys(from, to)
  if (direct.length) return direct
  if (distanceMetres(from.coordinate, to.coordinate) < 3500) return []
  // A finite set of researched rail gateways, with at most one road ride at
  // either end. No arbitrary transfer search or repeated road service.
  const straight = distanceMetres(from.coordinate, to.coordinate)
  const candidates: { journey: Journey; distance: number }[] = []
  const access = gateways.map((at) => ({ at, prefix: oneRideByMode(roadJourneys(from, at)), suffix: oneRideByMode(roadJourneys(at, to)) }))
  const add = (journey: Journey, distance: number) => {
    if (rides(journey) <= 3 && distance <= straight * 1.75) candidates.push({ journey, distance })
  }
  for (const { at, prefix, suffix } of access) {
    const viaDistance = distanceMetres(from.coordinate, at.coordinate) + distanceMetres(at.coordinate, to.coordinate)
    if (viaDistance > straight * 1.75) continue
    for (const first of prefix) for (const second of metroRailJourneys(at, to).slice(0, 1)) add(combine(first, second, at.name, from, to), viaDistance)
    for (const first of metroRailJourneys(from, at).slice(0, 1)) for (const second of suffix) add(combine(first, second, at.name, from, to), viaDistance)
  }
  for (const a of access) for (const b of access) {
    if (a.at.id === b.at.id || !a.prefix.length || !b.suffix.length) continue
    const viaDistance = distanceMetres(from.coordinate, a.at.coordinate) + distanceMetres(a.at.coordinate, b.at.coordinate) + distanceMetres(b.at.coordinate, to.coordinate)
    if (viaDistance > straight * 1.75) continue
    for (const first of a.prefix) for (const last of b.suffix) for (const train of metroRailJourneys(a.at, b.at).slice(0, 1)) {
      const firstServices = new Set(first.steps.filter((step) => !['walk', 'arrival'].includes(step.kind)).map((step) => step.title))
      if (last.steps.some((step) => firstServices.has(step.title))) continue
      add(combine(combine(first, train, a.at.name, from, b.at), last, b.at.name, from, to), viaDistance)
    }
  }
  const seen = new Set<string>()
  return candidates.sort((a, b) => rides(a.journey) - rides(b.journey) || a.distance - b.distance).filter(({ journey }) => {
    if (seen.has(journey.id)) return false
    seen.add(journey.id); return true
  }).slice(0, 3).map(({ journey }) => journey)
}

export function galaJourneys(from: Place, to: Place): Journey[] {
  const fromBGC = distanceMetres(from.coordinate, market.coordinate) <= 1000
  const toBGC = distanceMetres(to.coordinate, market.coordinate) <= 1000
  if (fromBGC && toBGC) return []
  if (toBGC) {
    const bus = roadJourneys(ayala, to).find((journey) => journey.id.includes('bgc-east-express'))
    if (!bus) return []
    return railConnections(from, ayala).map((first) => combine(first, bus, 'Ayala', from, to)).filter((journey) => rides(journey) <= 4).slice(0, 3)
  }
  if (fromBGC) {
    const bus = roadJourneys(from, ayala).find((journey) => journey.id.includes('bgc-east-express'))
    if (!bus) return []
    return railConnections(ayala, to).map((second) => combine(bus, second, 'Ayala', from, to)).filter((journey) => rides(journey) <= 4).slice(0, 3)
  }
  return railConnections(from, to)
}

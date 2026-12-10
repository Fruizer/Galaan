import { distanceMetres } from './geography.ts'
import { metroRailJourneys } from './metroNetwork.ts'
import { roadJourneys } from './roadNetwork.ts'
import type { Journey, Place } from './types'

const cubao: Place = { id: 'connection-cubao', name: 'Cubao', address: 'Interchange area, not a shared boarding bay', coordinate: [121.0527, 14.6215], kind: 'reference' }
const ayala: Place = { id: 'connection-ayala', name: 'MRT Ayala / McKinley Exchange', address: 'Makati · follow signed public station and terminal access', coordinate: [121.0275404, 14.5487554], kind: 'reference' }
const market: Place = { id: 'connection-market', name: 'Market! Market! BGC Bus terminal area', address: 'Taguig · check the current bus bay', coordinate: [121.0559966, 14.5492886], kind: 'reference' }
const rides = (journey: Journey) => journey.steps.filter((step) => !['walk', 'arrival'].includes(step.kind)).length

function combine(first: Journey, second: Journey, at: 'Cubao' | 'Ayala', from: Place, to: Place): Journey {
  const features = [...(first.geometry?.features ?? []), ...(second.geometry?.features ?? [])]
  const vehicles = [...new Set([...(first.vehicles ?? (first.vehicle ? [first.vehicle] : [])), ...(second.vehicles ?? (second.vehicle ? [second.vehicle] : []))])]
  const firstSteps = first.steps.slice(0, -1), secondSteps = second.steps.slice(1)
  const partial = !first.geometry?.features.length || !second.geometry?.features.length || first.pathCoverage === 'partial' || second.pathCoverage === 'partial'
  const approximate = features.some((feature) => feature.properties?.alignment === 'estimated')
  const sourceMap = new Map([...first.sources, ...second.sources].map((source) => [source.url, source]))
  const routeLabels = [...(first.routeLabels ?? [first.title]), ...(second.routeLabels ?? [second.title])]
  return {
    id: `connect:${first.id}+${second.id}`, title: routeLabels.join(' + '), routeLabels, subtitle: `${from.name} → ${at} → ${to.name} · ${rides(first) + rides(second)} rides + walk`, kind: 'transit', vehicle: vehicles[0], vehicles, complete: false,
    status: 'Connected route · check each loading point', fare: 'Full fare not yet confirmed · each service charges separately',
    geometry: features.length ? { type: 'FeatureCollection', features } : undefined, pathCoverage: partial ? 'partial' : approximate ? 'approximate' : 'mapped',
    geometryLabel: partial ? (approximate ? 'Partial path · dashed: approximate corridor · missing rides and walks not drawn' : 'Some ride sections shown · missing rides and walks not drawn') : approximate ? 'Solid: mapped sections · dashed: approximate corridor · walks not drawn' : 'Mapped ride sections · station and terminal walks not drawn',
    steps: [...firstSteps, { kind: 'walk', title: `Change rides in ${at}`, description: at === 'Ayala' ? 'MRT Ayala, One Ayala and the BGC Bus terminal are separate. Use the signed pedestrian connection to McKinley Exchange for the BGC bus, or the signed MRT entrance for the train. Confirm the active bay / entrance.' : 'Cubao has separate road terminals and LRT-2 / MRT-3 stations. Ask for a permitted drop-off near your next station or queue, then follow signed public / mall pedestrian paths. Confirm the open entrance.', caution: 'This walking connection is not drawn or timed. No direct vehicle-to-vehicle transfer or barrier-free route is promised.' }, ...secondSteps],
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
  // Only one road access leg through the researched Cubao hub. Never turn a
  // short local Marikina trip into an invented round trip across the city.
  const prefix = oneRideByMode(roadJourneys(from, cubao)), suffix = oneRideByMode(roadJourneys(cubao, to))
  const onward = metroRailJourneys(cubao, to).slice(0, 1), inbound = metroRailJourneys(from, cubao).slice(0, 1)
  return [...prefix.flatMap((first) => onward.map((second) => combine(first, second, 'Cubao', from, to))), ...inbound.flatMap((first) => suffix.map((second) => combine(first, second, 'Cubao', from, to)))].filter((journey) => rides(journey) <= 3).slice(0, 3)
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

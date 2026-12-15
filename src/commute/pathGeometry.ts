import paths from './data/road-paths.json' with { type: 'json' }
import corridors from './data/estimated-road-corridors.json' with { type: 'json' }
import { distanceMetres } from './geography.ts'
import type { RoadDirection, RoadHub } from './roadNetworkData'
import type { Coordinate, RouteGeometry } from './types'

type SourcePath = { parts: number[][][] }
const mapped = paths.routes as Record<string, SourcePath>
const approximate = corridors.routes as Record<string, { coordinates: number[][]; basis: string }>

// Clip to source vertices while preserving every original break. In particular,
// never join the known gap in the Parang → Cubao OSM relation.
export function clipMappedPath(parts: number[][][], from: Coordinate[], to: Coordinate[], radius = 1100): number[][][] {
  const flat = parts.flatMap((part, section) => {
    const closed = part.length > 2 && part[0][0] === part.at(-1)![0] && part[0][1] === part.at(-1)![1]
    // A loop's source can start mid-route. Unroll once so boarding near its
    // end may reach an earlier-listed stop, without reversing the loop.
    const ordered = closed ? [...part, ...part.slice(1)] : part
    return ordered.map((point) => ({ point: point as Coordinate, section }))
  })
  const closest = (anchors: Coordinate[]) => flat.map((entry, index) => ({ index, distance: Math.min(...anchors.map((anchor) => distanceMetres(anchor, entry.point))) })).filter((entry) => entry.distance <= radius).sort((a, b) => a.distance - b.distance).slice(0, 32)
  let best: { start: number; end: number; score: number } | undefined
  for (const a of closest(from)) for (const b of closest(to)) {
    if (b.index <= a.index) continue
    const score = a.distance + b.distance + (b.index - a.index) * .05
    if (!best || score < best.score) best = { start: a.index, end: b.index, score }
  }
  if (!best) return []
  const selected = flat.slice(best.start, best.end + 1)
  return [...new Set(selected.map((entry) => entry.section))].map((section) => selected.filter((entry) => entry.section === section).map((entry) => entry.point)).filter((part) => part.length >= 2)
}

export function roadPath(service: string, direction: RoadDirection, from: RoadHub, to: RoadHub): RouteGeometry['features'] {
  if (service === 'cubao-morayta-espana') {
    const key = direction.stops[0] === 'morayta' ? 'morayta-cubao' : 'cubao-morayta'
    const corridor = approximate[key]
    if (!corridor) return []
    const sections = from.id !== 'welcome' && to.id !== 'welcome' ? [corridor.coordinates] : clipMappedPath([corridor.coordinates], from.anchors, to.anchors, 500)
    return sections.map((coordinates) => ({ type: 'Feature', properties: { alignment: 'estimated', source: 'OSM named streets + rider-reported corridor', service, basis: corridor.basis }, geometry: { type: 'LineString', coordinates } }))
  }
  const relations: Record<string, number> = {
    'cubao-feu-recto': 14885771,
    'cubao-parang-modern': direction.stops[0] === 'cubao' ? 11382146 : 15021424,
    'morayta-divisoria-jeep': direction.stops[0] === 'morayta' ? 11613216 : 11291809,
    'bgc-east-express': 11192398,
  }
  const relation = relations[service], shape = mapped[String(relation)]
  if (!shape) return []
  const sections = clipMappedPath(shape.parts, from.anchors, to.anchors)
  return sections.map((coordinates) => ({ type: 'Feature', properties: { alignment: 'mapped', source_gap: sections.length > 1, source: `https://www.openstreetmap.org/relation/${relation}`, service }, geometry: { type: 'LineString', coordinates } }))
}

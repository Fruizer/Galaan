import assert from 'node:assert/strict'
import { test } from 'node:test'
import { galaPlaces } from '../src/commute/destinations.ts'
import { matchRoadHub, roadJourneys } from '../src/commute/roadNetwork.ts'
import { pilotJourneys } from '../src/commute/journeys.ts'
import { connectionRequests, withWalkingConnections } from '../src/commute/walkingConnections.ts'
import { distanceMetres } from '../src/commute/geography.ts'
import type { Place } from '../src/commute/types'

const spot = (id: string) => galaPlaces.find((place) => place.id === id)!
const odelco = spot('spot-odelco'), holy = spot('spot-holy-cross-quirino'), north = spot('spot-sm-north')
const rides = (journey: ReturnType<typeof pilotJourneys>[number]) => journey.steps.filter((step) => !['walk', 'arrival'].includes(step.kind))

test('public Odelco and Holy Cross references match a distinct bounded area, preserving the selected pin', () => {
  for (const place of [odelco, holy]) assert.equal(matchRoadHub(place)?.id, 'holy-cross')
  assert.equal(matchRoadHub(spot('spot-sm-novaliches'))?.id, 'sm-novaliches')
  assert.equal(matchRoadHub(spot('spot-quirino-mindanao'))?.id, 'quirino-mindanao')
  const before = structuredClone(odelco)
  const options = pilotJourneys(odelco, north)
  assert.ok(options.length > 0)
  assert.deepEqual(odelco, before)
  const unrelated: Place = { ...odelco, name: 'Holy Cross', coordinate: [121.064, 14.649] }
  assert.notEqual(matchRoadHub(unrelated)?.id, 'holy-cross', 'No name-only match to Holy Cross / Krus na Ligas')
  assert.notEqual(matchRoadHub({ ...odelco, coordinate: [121.018, 14.712] })?.id, 'holy-cross', 'Do not stretch into distant private streets')
})

test('Odelco ↔ SM North offers direct UV/bus and an explicitly two-jeep alternative', () => {
  for (const [from, to] of [[odelco, north], [north, odelco]]) {
    const options = roadJourneys(from, to)
    for (const mode of ['uv', 'bus'] as const) assert.ok(options.some((journey) => journey.vehicle === mode && rides(journey).length === 1))
    const jeep = options.find((journey) => rides(journey).length === 2 && rides(journey).every((step) => step.kind === 'jeep'))!
    assert.ok(jeep)
    assert.ok(jeep.steps.some((step) => step.title.startsWith('Change rides in Quirino–Mindanao')))
    assert.ok(jeep.steps.some((step) => step.caution?.includes('not checked')))
    const ordered = pilotJourneys(from, to)
    assert.equal(rides(ordered[0]).length, 1)
    assert.ok(options.every((journey) => !journey.geometry && journey.pathCoverage === 'partial' && !journey.duration && !journey.fare.includes('₱')))
  }
})

test('Novaliches-via-Fairview bus supports only named areas, with distinct outbound and return instructions', () => {
  for (const from of [odelco, spot('spot-sm-novaliches'), spot('spot-sm-fairview')]) {
    assert.ok(roadJourneys(from, north).some((journey) => journey.id.includes('fairview-north-nova-bus')))
    assert.ok(roadJourneys(north, from).some((journey) => journey.id.includes('fairview-north-nova-bus')))
  }
  assert.ok(roadJourneys(north, odelco).find((journey) => journey.vehicle === 'bus')!.steps.some((step) => step.title.includes('via Novaliches')))
  assert.ok(roadJourneys(north, odelco).find((journey) => journey.vehicle === 'uv')!.steps.some((step) => step.description.includes('Bayan-only')))
  assert.ok(!roadJourneys(holy, north).some((journey) => rides(journey).length === 1 && journey.vehicle === 'jeep'), 'Do not relabel the Balintawak jeep as a direct North EDSA jeep')
})

test('a sourced public-road approach enables a real access walk without filling the missing ride', async () => {
  const option = roadJourneys(odelco, north).find((journey) => journey.vehicle === 'uv')!
  const requests = connectionRequests(option, odelco, north)
  assert.equal(requests.length, 1)
  assert.deepEqual(requests[0].from.coordinate, odelco.coordinate)
  assert.deepEqual(requests[0].to.coordinate, holy.coordinate)
  assert.equal(requests[0].to.areaOnly, true)
  assert.ok(requests[0].to.source.includes('openstreetmap.org/node/502956581'))
  const enriched = await withWalkingConnections(option, odelco, north, new AbortController().signal, async (from, to) => ({
    ...option, id: 'test-public-access', kind: 'walk', duration: 1000, distance: 1300,
    geometry: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { mode: 'walk' }, geometry: { type: 'LineString', coordinates: [from.coordinate, to.coordinate] } }] },
  }))
  assert.equal(enriched.walking?.mapped, 1)
  assert.equal(enriched.pathCoverage, 'partial')
  assert.ok(enriched.geometry?.features.every((feature) => feature.properties?.mode === 'walk'))
  assert.ok(enriched.geometryLabel.includes('Ride path not mapped'))
  assert.ok(enriched.steps.some((step) => step.caution?.includes('not a confirmed loading curb')))
})

test('Holy Cross feeder connects to rail for FEU and Makati, with no invented fare or total time', () => {
  for (const destination of [spot('spot-feu-tech'), spot('spot-greenbelt')]) for (const [from, to] of [[odelco, destination], [destination, odelco]]) {
    const options = pilotJourneys(from, to).filter((journey) => journey.vehicles?.includes('rail'))
    assert.ok(options.length > 0, `${from.name} → ${to.name}`)
    assert.ok(options.every((journey) => rides(journey).length <= 3 && !journey.complete && !journey.duration))
    assert.ok(options.some((journey) => journey.steps.some((step) => step.title.includes('Change rides in SM North'))))
    assert.ok(options.every((journey) => journey.steps.some((step) => step.kind === 'walk' && step.title.startsWith('Change rides'))))
  }
})

test('Odelco can use the nearer SM Novaliches bus approach without duplicate service cards or local backtracking', () => {
  const options = roadJourneys(odelco, north)
  const bus = options.filter((journey) => journey.id.includes('fairview-north-nova-bus'))
  assert.equal(bus.length, 1, 'Nearby boarding choices must not duplicate the same bus')
  assert.ok(bus[0].subtitle.startsWith('SM Novaliches'), 'Name the actual boarding area separately from the origin pin')
  const walk = connectionRequests(bus[0], odelco, north)[0]
  assert.deepEqual(walk.from.coordinate, odelco.coordinate)
  assert.ok(walk.to.source.includes('8631620856'))
  assert.ok(distanceMetres(odelco.coordinate, walk.to.coordinate) < distanceMetres(odelco.coordinate, holy.coordinate))
  assert.deepEqual(roadJourneys(odelco, spot('spot-sm-novaliches')), [], 'Do not walk farther to a bus then ride back for a short local trip')
})

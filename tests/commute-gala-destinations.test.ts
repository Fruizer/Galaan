import assert from 'node:assert/strict'
import { test } from 'node:test'
import { galaPlaces } from '../src/commute/destinations.ts'
import { cubaoExpo, feuTech, pilotJourneys } from '../src/commute/journeys.ts'
import { distanceMetres } from '../src/commute/geography.ts'
import { roadJourneys, matchRoadHub } from '../src/commute/roadNetwork.ts'
import { clipMappedPath } from '../src/commute/pathGeometry.ts'
import { metroRailJourneys } from '../src/commute/metroNetwork.ts'
import { mapPathState } from '../src/commute/mapPresentation.ts'
import rail from '../src/commute/data/metro-rail-network.json' with { type: 'json' }
import type { Coordinate, Place } from '../src/commute/types'

const spot = (id: string) => galaPlaces.find((place) => place.id === id)!
const ayala: Place = { id: 'ayala', name: 'Ayala', address: 'Public reference', coordinate: [121.0275404, 14.5487554] }

test('gala places in every requested area get transit from FEU and Cubao, including return trips', () => {
  assert.deepEqual(new Set(galaPlaces.map((place) => place.area)), new Set(['Near FEU', 'National Museums', 'Intramuros', 'Binondo', 'Makati', 'BGC', 'Cubao', 'Marikina', 'Quezon City', 'Masinag']))
  for (const origin of [feuTech, cubaoExpo]) for (const destination of galaPlaces) {
    if (distanceMetres(origin.coordinate, destination.coordinate) < 1200) continue
    for (const [from, to] of [[origin, destination], [destination, origin]]) {
      const options = pilotJourneys(from, to)
      assert.ok(options.length > 0, `${from.name} → ${to.name}`)
      assert.ok(options.every((journey) => !journey.complete && !journey.duration), 'Never present a full transit time as checked')
    }
  }
})

test('Cubao → Makati uses MRT-3; museum and Intramuros journeys change from LRT-2 to LRT-1', () => {
  assert.ok(pilotJourneys(cubaoExpo, spot('spot-greenbelt')).some((journey) => journey.title === 'MRT-3'))
  for (const id of ['spot-fine-arts', 'spot-anthropology', 'spot-natural-history', 'spot-cathedral', 'spot-fort-santiago']) {
    const options = pilotJourneys(cubaoExpo, spot(id))
    assert.ok(options.some((journey) => journey.title === 'LRT-2 + LRT-1'), id)
    assert.ok(options.some((journey) => journey.steps.some((step) => step.title.includes('Recto ↔ Doroteo Jose'))))
  }
  assert.ok(!pilotJourneys(feuTech, cubaoExpo).some((journey) => journey.title.includes('MRT-3')), 'Do not offer the long Taft detour beside a direct LRT-2 trip')
})

test('BGC options include the actual bus section and terminal walk, not only the train path', () => {
  const destination = spot('spot-high-street')
  for (const [from, to] of [[cubaoExpo, destination], [destination, cubaoExpo], [feuTech, destination]]) {
    const journey = pilotJourneys(from, to).find((journey) => journey.title.includes('BGC Bus'))!
    assert.ok(journey)
    assert.ok(journey.geometry?.features.some((feature) => feature.properties?.source === 'https://www.openstreetmap.org/relation/11192398'))
    assert.ok(journey.steps.some((step) => step.description.includes('Market! Market!')))
    assert.ok(journey.steps.some((step) => step.title.includes('Change rides in Ayala')))
  }
  const outbound = roadJourneys(ayala, destination)[0], inbound = roadJourneys(destination, ayala)[0]
  const a = outbound.geometry!.features[0].geometry.coordinates as Coordinate[], b = inbound.geometry!.features[0].geometry.coordinates as Coordinate[]
  assert.ok(distanceMetres(a[0], ayala.coordinate) < 400)
  assert.ok(distanceMetres(a.at(-1)!, spot('spot-market-market').coordinate) < 400)
  assert.ok(distanceMetres(b[0], spot('spot-market-market').coordinate) < 400)
  assert.ok(distanceMetres(b.at(-1)!, ayala.coordinate) < 400)
  assert.notDeepEqual(a, [...b].reverse(), 'The bus loop has distinct outward and return streets')
})

test('FEU–Cubao jeep has an explicitly approximate corridor in both directions', () => {
  for (const [from, to] of [[feuTech, cubaoExpo], [cubaoExpo, feuTech]]) {
    const jeep = roadJourneys(from, to).find((journey) => journey.id.includes('cubao-morayta-espana'))!
    assert.equal(jeep.pathCoverage, 'approximate')
    assert.ok(jeep.geometry!.features.every((feature) => feature.properties?.alignment === 'estimated'))
    assert.ok(jeep.steps.some((step) => step.caution?.includes('not a direction-checked jeep trace')))
    assert.ok(jeep.geometryLabel.includes('not turn-by-turn'))
  }
})

test('a missing ride never hides approximation in the map card, legend or caption', () => {
  const trip = roadJourneys(feuTech, spot('spot-riverbanks')).find((journey) => journey.geometry?.features.some((feature) => feature.properties?.alignment === 'estimated'))!
  assert.equal(trip.pathCoverage, 'partial')
  const state = mapPathState(trip)
  assert.ok(state.partial && state.approximate)
  assert.ok(state.label.includes('Partial') && state.label.includes('approximate'))
  assert.ok(trip.geometryLabel.includes('Partial') && trip.geometryLabel.includes('approximate'))
  assert.equal(mapPathState(null).approximate, false)
})

test('closed route geometry wraps without reversal; disconnected parts never acquire a made-up bridge', () => {
  const loop = [[[121, 14], [121.001, 14], [121.001, 14.001], [121, 14.001], [121, 14]]]
  const wrapped = clipMappedPath(loop, [[121, 14.001]], [[121.001, 14]], 5)
  assert.deepEqual(wrapped, [[[121, 14.001], [121, 14], [121.001, 14]]])
  const split = [[[121, 14], [121.001, 14]], [[121.002, 14], [121.003, 14]]]
  assert.deepEqual(clipMappedPath(split, [[121, 14]], [[121.003, 14]], 5), split)
})

test('all 51 stations retain separate directional track geometry with no missing adjacent edges', () => {
  assert.equal(rail.stations.length, 51)
  assert.equal(rail.edges.length, 96)
  for (const line of ['lrt1', 'lrt2', 'mrt3']) {
    const stations = rail.stations.filter((station) => station.line === line)
    for (let index = 1; index < stations.length; index++) for (const [from, to] of [[stations[index - 1], stations[index]], [stations[index], stations[index - 1]]]) {
      const edge = rail.edges.find((edge) => edge.from_id === from.id && edge.to_id === to.id)!
      assert.ok(edge && edge.coordinates.length > 1, `${from.id} → ${to.id}`)
      // Opposite-direction source stop positions can be offset along a long
      // station (Boni is 202 m); these are track references, not entrance pins.
      assert.ok(distanceMetres(edge.coordinates[0] as Coordinate, from.coordinate as Coordinate) < 250)
      assert.ok(distanceMetres(edge.coordinates.at(-1)! as Coordinate, to.coordinate as Coordinate) < 250)
    }
  }
  assert.deepEqual(metroRailJourneys(feuTech, { ...feuTech, coordinate: [120.989, 14.605] }), [], 'Do not invent a train ride for a short local walk')
})

test('Binondo coverage stays north of the river and does not mislabel Fort Santiago', () => {
  assert.equal(matchRoadHub(spot('spot-binondo-church'))?.id, 'binondo')
  assert.notEqual(matchRoadHub(spot('spot-fort-santiago'))?.id, 'binondo')
  assert.ok(!roadJourneys(feuTech, spot('spot-fort-santiago')).some((journey) => journey.id.includes('morayta-divisoria')))
})


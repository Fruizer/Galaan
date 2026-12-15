import assert from 'node:assert/strict'
import { test } from 'node:test'
import { galaPlaces } from '../src/commute/destinations.ts'
import { pilotJourneys } from '../src/commute/journeys.ts'
import { matchRoadHub, roadJourneys } from '../src/commute/roadNetwork.ts'
import { distanceMetres } from '../src/commute/geography.ts'
import type { Coordinate } from '../src/commute/types'

const spot = (id: string) => galaPlaces.find((place) => place.id === id)!
const welcome = spot('spot-welcome'), north = spot('spot-sm-north'), feu = spot('spot-feu-tech'), cubao = spot('spot-cubao-expo')
const rides = (journey: ReturnType<typeof pilotJourneys>[number]) => journey.steps.filter((step) => !['walk', 'arrival'].includes(step.kind))

test('Welcome and Sun Residences match the bounded Welcome area without name-only or city-centroid fallback', () => {
  for (const place of [welcome, spot('spot-sun-residences')]) assert.equal(matchRoadHub(place)?.id, 'welcome')
  assert.notEqual(matchRoadHub({ ...welcome, coordinate: [121.0486254, 14.6510546] })?.id, 'welcome', 'Reject failed UDMC city-centroid result')
  assert.notEqual(matchRoadHub({ ...welcome, coordinate: [120.99, 14.618] })?.id, 'welcome', 'Do not expand Welcome into distant Sampaloc streets')
})

test('Welcome ↔ SM North jeep instructions keep Quezon Avenue, West Avenue and the footbridge distinct', () => {
  for (const [from, to] of [[welcome, north], [north, welcome]]) {
    const options = pilotJourneys(from, to)
    const jeep = options.find((journey) => journey.id.includes('welcome-north-jeep'))!
    assert.ok(jeep)
    assert.equal(rides(jeep).length, 1)
    assert.equal(rides(options[0]).length, 1, 'A direct jeep precedes transfer options')
    assert.ok(jeep.steps.some((step) => /West Avenue/.test(step.description)))
    assert.ok(!jeep.duration && !jeep.geometry && !jeep.fare.includes('₱'))
  }
  assert.ok(roadJourneys(north, welcome)[0].steps.some((step) => step.description.includes('Caltex')))
})

test('Welcome ↔ FEU and Fairview offer the researched direct modes with direction-specific signboards', () => {
  for (const destination of [feu, spot('spot-sm-fairview')]) for (const [from, to] of [[welcome, destination], [destination, welcome]]) {
    const options = roadJourneys(from, to)
    assert.ok(options.some((journey) => journey.vehicle === 'uv' && rides(journey).length === 1))
    assert.ok(options.some((journey) => journey.vehicle === 'bus' && rides(journey).length === 1))
    if (destination.id === feu.id) assert.ok(options.some((journey) => journey.vehicle === 'jeep' && rides(journey).length === 1))
  }
  const toFEU = roadJourneys(welcome, feu).find((journey) => journey.vehicle === 'jeep')!
  const fromFEU = roadJourneys(feu, welcome).find((journey) => journey.vehicle === 'jeep')!
  assert.ok(rides(toFEU)[0].title.includes('Remedios'))
  assert.ok(rides(fromFEU)[0].title.includes('Cubao'))
})

test('intermediate España corridor shapes clip at Welcome and retain their source direction', () => {
  for (const destination of [feu, cubao]) for (const [from, to] of [[welcome, destination], [destination, welcome]]) {
    const journey = roadJourneys(from, to).find((journey) => journey.id.includes('cubao-morayta-espana'))!
    assert.ok(journey)
    assert.equal(journey.pathCoverage, 'approximate')
    const feature = journey.geometry?.features[0]
    assert.equal(feature?.geometry.type, 'LineString')
    const coords = feature!.geometry.coordinates as Coordinate[]
    assert.ok(distanceMetres(coords[0], from.coordinate) < 600, `${from.name}: clipped start`)
    assert.ok(distanceMetres(coords.at(-1)!, to.coordinate) < 600, `${to.name}: clipped end`)
    assert.ok(journey.geometry?.features.every((feature) => feature.properties?.alignment === 'estimated'))
    assert.ok(journey.steps.some((step) => step.caution?.includes('not a direction-checked jeep trace')))
    if (destination.id === cubao.id) assert.ok(coords.every((point) => distanceMetres(point, feu.coordinate) > 1500), 'Do not show the unused Welcome–Morayta section')
  }
})

test('QCity Route 3 has both endpoints and passenger requirements without invented intermediate stops', () => {
  const katipunan = { id: 'public-katipunan', name: 'Katipunan / Aurora', address: 'Public station area', coordinate: [121.0728209, 14.6309477] as Coordinate }
  for (const [from, to] of [[welcome, katipunan], [katipunan, welcome]]) {
    const bus = roadJourneys(from, to).find((journey) => journey.id.includes('qcity-route-3'))!
    assert.ok(bus && !bus.complete && !bus.geometry && !bus.duration)
    assert.ok(bus.fare.includes('QCitizen'))
    assert.ok(bus.steps.some((step) => /passenger requirements|QCitizen/.test(step.description)))
  }
  assert.ok(!roadJourneys(welcome, cubao).some((journey) => journey.id.includes('qcity-route-3')), 'Do not infer an intermediate Cubao stop')
})

test('Welcome connects to Binondo, Marikina and Holy Cross with bounded, separately described transfers', () => {
  for (const destination of [spot('spot-binondo-church'), spot('spot-riverbanks'), spot('spot-odelco')]) for (const [from, to] of [[welcome, destination], [destination, welcome]]) {
    const options = roadJourneys(from, to)
    assert.ok(options.length > 0 && options.length <= 6, `${from.name} → ${to.name}`)
    assert.ok(options.every((journey) => rides(journey).length <= 2 && !journey.duration && !journey.complete))
    assert.ok(options.every((journey) => journey.steps.some((step) => step.title.startsWith('Change rides'))))
  }
  const binondo = roadJourneys(welcome, spot('spot-binondo-church'))
  assert.ok(binondo.every((journey) => journey.steps.some((step) => step.title.includes('Change rides in Morayta'))))
  assert.equal(new Set(binondo.map((journey) => journey.id)).size, binondo.length)
})

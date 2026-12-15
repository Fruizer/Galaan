import assert from 'node:assert/strict'
import { test } from 'node:test'
import { journeyRideCount, journeyStepFocus } from '../src/commute/mobileJourney.ts'
import type { Journey, Place, RouteGeometry } from '../src/commute/types'

const from: Place = { id: 'a', name: 'A public place', address: '', coordinate: [121.04, 14.6] }
const to: Place = { id: 'b', name: 'Another public place', address: '', coordinate: [121.05, 14.61] }
const path = (properties: Record<string, unknown>): RouteGeometry['features'][number] => ({ type: 'Feature', properties, geometry: { type: 'LineString', coordinates: [from.coordinate, to.coordinate] } })
const base: Journey = { id: 'test', title: 'Transit', subtitle: '', kind: 'transit', complete: false, status: 'Unconfirmed curb', fare: 'Fare not confirmed', geometryLabel: 'Partial', steps: [], sources: [] }

test('mobile summaries count rides without treating access walks and arrival as transfers', () => {
  const journey: Journey = { ...base, steps: [{ kind: 'walk', title: 'Approach', description: '' }, { kind: 'jeep', title: 'Jeep', description: '' }, { kind: 'walk', title: 'Transfer', description: '' }, { kind: 'rail', title: 'LRT-2', description: '' }, { kind: 'arrival', title: 'Arrive', description: '' }] }
  assert.equal(journeyRideCount(journey), 2)
})

test('showing a missing road step uses its reference area without inventing a line', () => {
  const journey: Journey = { ...base, steps: [{ kind: 'jeep', title: 'Board the jeep', description: '', boarding: { coordinate: from.coordinate, label: 'Area', source: 'reported', areaOnly: true }, alighting: { coordinate: to.coordinate, label: 'Area', source: 'reported', areaOnly: true } }] }
  const focus = journeyStepFocus(journey, 0, from, to)!
  assert.deepEqual(focus.geometry.features, [])
  assert.deepEqual(focus.points, [from.coordinate, to.coordinate])
  assert.equal(focus.areaOnly, true)
})

test('a walking step highlights only its own routed connection, never another walk or a ride', () => {
  const walking = path({ mode: 'walk', connection_step: 0 })
  const journey: Journey = { ...base, geometry: { type: 'FeatureCollection', features: [walking, path({ mode: 'walk', connection_step: 2 }), path({ alignment: 'estimated' })] }, steps: [{ kind: 'walk', title: 'Approach', description: '' }, { kind: 'jeep', title: 'Ride', description: '' }] }
  assert.deepEqual(journeyStepFocus(journey, 0, from, to)?.geometry.features, [walking])
  assert.equal(journeyStepFocus(journey, 0, from, to)?.areaOnly, false)
})

test('multi-line rail journeys highlight only the selected line and preserve approximate geometry metadata', () => {
  const first = path({ line: 'lrt2', alignment: 'mapped' })
  const second = path({ line: 'mrt3', alignment: 'mapped' })
  const journey: Journey = { ...base, geometry: { type: 'FeatureCollection', features: [first, second] }, steps: [{ kind: 'rail', title: 'Ride LRT-2', description: '' }, { kind: 'rail', title: 'Ride MRT-3', description: '' }] }
  assert.deepEqual(journeyStepFocus(journey, 1, from, to)?.geometry.features, [second])
  const approximate = path({ alignment: 'estimated', service: 'reported-corridor' })
  const direct: Journey = { ...base, geometry: { type: 'FeatureCollection', features: [approximate] }, steps: [{ kind: 'jeep', title: 'Ride', description: '' }] }
  assert.equal(journeyStepFocus(direct, 0, from, to)?.geometry.features[0].properties?.alignment, 'estimated')
})

test('walking-only turn text without segment coordinates is not presented as a mapped turn', () => {
  const journey: Journey = { ...base, kind: 'walk', geometry: { type: 'FeatureCollection', features: [path({ mode: 'walk' })] }, steps: [{ kind: 'walk', title: 'Start', description: '' }, { kind: 'walk', title: 'Turn left', description: '' }, { kind: 'arrival', title: 'Arrive', description: '' }] }
  assert.equal(journeyStepFocus(journey, 1, from, to), null)
  assert.deepEqual(journeyStepFocus(journey, 2, from, to)?.points, [to.coordinate])
  assert.equal(journeyStepFocus(journey, 99, from, to), null)
})

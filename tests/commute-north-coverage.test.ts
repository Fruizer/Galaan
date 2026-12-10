import assert from 'node:assert/strict'
import { test } from 'node:test'
import { roadHubs } from '../src/commute/roadNetworkData.ts'
import { roadJourneys, matchRoadHub } from '../src/commute/roadNetwork.ts'
import { pilotJourneys, feuTech, cubaoExpo } from '../src/commute/journeys.ts'
import { galaPlaces } from '../src/commute/destinations.ts'
import type { Place } from '../src/commute/types'

const area = (id: string): Place => { const hub = roadHubs.find((hub) => hub.id === id)!; return { id, name: hub.name, address: 'Public test area', coordinate: hub.anchors[0] } }
const rideCount = (journey: ReturnType<typeof pilotJourneys>[number]) => journey.steps.filter((step) => !['walk', 'arrival'].includes(step.kind)).length

test('Fairview and Terraces match together; Nova Bayan, SM Novaliches and inner Lagro stay distinct', () => {
  for (const id of ['spot-sm-fairview', 'spot-fairview-terraces']) assert.equal(matchRoadHub(galaPlaces.find((spot) => spot.id === id)!)?.id, 'fairview')
  for (const id of ['nova-bayan', 'sm-novaliches', 'panorama', 'masinag']) assert.equal(matchRoadHub(area(id))?.id, id)
  assert.equal(matchRoadHub({ ...area('fairview'), coordinate: [121.070, 14.743] }), null, 'No service into inner Lagro inferred from the mall area')
  assert.notEqual(matchRoadHub({ ...area('panorama'), coordinate: [121.120835, 14.648429] })?.id, 'panorama', 'Never use the failed Marikina city-centroid geocode as a gate')
})

test('Fairview ↔ Cubao jeep and Fairview ↔ FEU UV / bus use their own directional signboards', () => {
  for (const [from, to] of [[area('fairview'), feuTech], [feuTech, area('fairview')]]) {
    const options = roadJourneys(from, to)
    assert.ok(options.some((journey) => journey.vehicle === 'uv'))
    assert.ok(options.some((journey) => journey.vehicle === 'bus'))
    assert.ok(options.every((journey) => rideCount(journey) === 1))
    assert.ok(options.every((journey) => !journey.geometry && !journey.duration && !journey.fare.includes('₱')))
    const ordered = pilotJourneys(from, to)
    assert.equal(rideCount(ordered[0]), 1, 'A direct UV/bus precedes the Cubao rail detour')
  }
  const inbound = roadJourneys(area('fairview'), cubaoExpo)[0]
  assert.ok(inbound.steps.some((step) => step.title.includes('Kalayaan')))
  const outbound = roadJourneys(cubaoExpo, area('fairview'))[0]
  assert.ok(outbound.steps.some((step) => step.description.includes('General Romulo')))
  assert.ok(outbound.steps.some((step) => step.description.includes('Litex-only')))
})

test('northern QCity and UV routes distinguish Farmers and preserve passenger requirements', () => {
  for (const id of ['nova-bayan', 'sm-novaliches']) for (const [from, to] of [[area(id), area('qc-hall')], [area('qc-hall'), area(id)]]) {
    const option = roadJourneys(from, to).find((journey) => journey.id.includes('qcity-route-4'))!
    assert.ok(option)
    assert.ok(option.fare.includes('QCitizen'))
    assert.ok(option.steps.some((step) => step.description.includes('QCitizen') || step.description.includes('passenger requirements')))
  }
  assert.ok(roadJourneys(cubaoExpo, area('nova-bayan'))[0].steps.some((step) => step.description.includes('Farmers')))
  assert.ok(!roadJourneys(cubaoExpo, area('nova-bayan'))[0].steps.some((step) => step.title.includes('Fairview')))
})

test('the reported Panorama e-trike stays distinct from modern jeeps and has no invented road line', () => {
  for (const [from, to] of [[area('panorama'), area('masinag')], [area('masinag'), area('panorama')]]) {
    const journey = roadJourneys(from, to).find((journey) => journey.vehicle === 'e-trike')!
    assert.ok(journey)
    assert.equal(journey.geometry, undefined)
    assert.equal(journey.pathCoverage, 'partial')
    assert.ok(journey.steps.some((step) => step.description.includes('Bon River')))
    assert.ok(journey.evidenceNote?.includes('unconfirmed'))
    assert.equal(journey.duration, undefined)
  }
  assert.ok(!roadJourneys(area('sss'), area('masinag')).some((journey) => journey.vehicle === 'e-trike'), 'Do not treat all SSS Village as a confirmed e-trike pickup')
})

test('new feeders connect to rail and each other without erasing the unknown road section', () => {
  const greenbelt = galaPlaces.find((spot) => spot.id === 'spot-greenbelt')!
  const bgc = galaPlaces.find((spot) => spot.id === 'spot-high-street')!
  for (const [from, to] of [[area('panorama'), feuTech], [feuTech, area('panorama')], [area('fairview'), greenbelt], [area('nova-bayan'), greenbelt], [area('fairview'), area('panorama')], [area('panorama'), area('fairview')]]) {
    const options = pilotJourneys(from, to).filter((journey) => journey.vehicles?.includes('rail'))
    assert.ok(options.length > 0, `${from.name} → ${to.name}`)
    assert.ok(options.every((journey) => rideCount(journey) <= 3 && journey.pathCoverage === 'partial' && !journey.duration))
    assert.ok(options.every((journey) => journey.steps.some((step) => step.kind === 'walk' && step.title.startsWith('Change rides'))))
  }
  assert.ok(pilotJourneys(area('fairview'), bgc).some((journey) => journey.title.includes('BGC Bus') && rideCount(journey) <= 4))
  for (const [from, to] of [[area('fairview'), area('binondo')], [area('binondo'), area('fairview')]]) {
    const options = roadJourneys(from, to)
    assert.ok(options.some((journey) => rideCount(journey) === 2 && journey.steps.some((step) => step.title.includes('Change rides in Morayta'))))
    assert.ok(options.every((journey) => !journey.steps.some((step) => step.title.includes('Change rides in Cubao'))))
  }
  assert.deepEqual(roadJourneys(area('parang'), area('fortune')), [], 'Preserve the local-detour guard')
})

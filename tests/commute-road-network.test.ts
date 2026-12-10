import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cubaoExpo, exampleFrom, exampleTo, feuManila, feuTech, pilotJourneys, smMarikina } from '../src/commute/journeys.ts'
import { matchRoadHub, roadJourneys } from '../src/commute/roadNetwork.ts'
import { roadEvidence, roadHubs, roadServices } from '../src/commute/roadNetworkData.ts'
import type { Place, TransitVehicle } from '../src/commute/types'

function area(id: string): Place {
  const hub = roadHubs.find((entry) => entry.id === id)!
  return { id, name: hub.name, address: 'Public reference for route tests', coordinate: hub.anchors[0] }
}

test('both FEU campuses match Morayta by coordinate, never another FEU campus by name', () => {
  for (const campus of [feuTech, feuManila]) assert.equal(matchRoadHub(campus)?.id, 'morayta')
  assert.equal(matchRoadHub({ ...feuTech, name: 'FEU Manila', coordinate: [121.067, 14.698] }), null)
  assert.equal(matchRoadHub({ ...feuTech, coordinate: [120.988, 14.615] }), null, 'Do not stretch the Morayta area into the rest of Sampaloc')
})

test('Cubao → FEU offers separate España and Recto jeeps; the return España ride has its own instructions', () => {
  for (const campus of [feuTech, feuManila]) {
    const outbound = roadJourneys(cubaoExpo, campus)
    assert.ok(outbound.some((journey) => journey.title.includes('España')))
    assert.ok(outbound.some((journey) => journey.title.includes('Recto')))
    assert.ok(outbound.some((journey) => journey.steps.some((step) => step.description.includes('West Point'))))
    const inbound = roadJourneys(campus, cubaoExpo)
    assert.ok(inbound.length > 0)
    assert.ok(inbound.every((journey) => !journey.id.includes('cubao-feu-recto')), 'Do not infer an unchecked reverse variant')
    assert.ok(inbound.some((journey) => journey.steps.some((step) => step.description.includes('Cubao via E. Rodriguez'))))
  }
})

test('Marikina endpoint areas offer distinct jeep, modern-jeep and listed UV options', () => {
  for (const id of ['sss', 'parang']) {
    for (const [from, to] of [[exampleFrom, area(id)], [area(id), exampleFrom]]) {
      const modes = new Set(roadJourneys(from, to).flatMap((journey) => journey.vehicles!))
      for (const mode of ['jeep', 'modern-jeep', 'uv'] as TransitVehicle[]) assert.ok(modes.has(mode), `${id}: ${mode}`)
    }
  }
  assert.ok(roadJourneys(area('fortune'), cubaoExpo).some((journey) => journey.vehicle === 'modern-jeep'))
  assert.ok(!roadJourneys(cubaoExpo, area('fortune')).some((journey) => journey.vehicle === 'modern-jeep'), 'Only Fortune → Cubao modern service is supported')
})

test('SM Marikina gets westbound jeep and bus, and QCity bus keeps both official directions', () => {
  const journeys = roadJourneys(smMarikina, cubaoExpo)
  assert.ok(journeys.some((journey) => journey.vehicle === 'jeep'))
  const bus = journeys.find((journey) => journey.vehicle === 'bus')!
  assert.ok(bus.steps.some((step) => step.description.includes('15th Avenue')))
  assert.deepEqual(roadJourneys(cubaoExpo, smMarikina), [], 'Never reverse the westbound-only bus/jeep research')
  for (const [from, to] of [[cubaoExpo, area('qc-hall')], [area('qc-hall'), cubaoExpo]]) {
    assert.ok(roadJourneys(from, to).some((journey) => journey.vehicle === 'bus' && journey.steps.some((step) => step.caution?.includes('QCitizen'))))
  }
})

test('common Marikina ↔ FEU trips compose no more than two rides with an explicit separate Cubao walk', () => {
  for (const id of ['sss', 'parang', 'fortune', 'concepcion', 'bayan', 'riverbanks']) {
    for (const [from, to] of [[area(id), feuTech], [feuManila, area(id)]]) {
      const journeys = roadJourneys(from, to)
      assert.ok(journeys.length > 0 && journeys.length <= 6, `${from.name} → ${to.name}`)
      assert.ok(journeys.every((journey) => journey.steps.filter((step) => !['arrival', 'walk'].includes(step.kind)).length === 2))
      assert.ok(journeys.every((journey) => journey.steps.some((step) => step.title.includes('separate loading areas') && step.caution?.includes('15th Avenue'))))
      assert.equal(new Set(journeys.map((journey) => journey.title)).size, journeys.length, 'España and Recto variants must be distinguishable before opening details')
    }
  }
  assert.ok(roadJourneys(smMarikina, feuTech).some((journey) => journey.vehicles?.includes('bus')))
  assert.ok(pilotJourneys(smMarikina, feuTech).some((journey) => journey.vehicle === 'rail'), 'Keep the direct LRT-2 alternative')
})

test('intermediate journeys get off at the requested area, not the route terminus', () => {
  const trip = roadJourneys(area('sss'), area('bayan')).find((journey) => journey.vehicle === 'jeep')!
  const ride = trip.steps.find((step) => step.kind === 'jeep')!
  assert.ok(ride.description.includes('Get off near Marikina Bayan / market'))
  assert.ok(ride.description.includes('vehicle continues beyond it'))
  assert.ok(!ride.description.includes('your requested Cubao / Aurora stop'), 'Boarding instructions must not replace Bayan with the route terminus')
  assert.ok(!ride.description.includes('permitted Cubao / Aurora stop nearest your destination'))
  assert.ok(!roadJourneys(exampleTo, exampleFrom).some((journey) => journey.steps.some((step) => step.description.includes('West Point'))), 'Katipunan–Cubao must not borrow Morayta boarding')
})

test('no local detour via Cubao, no same-area ride, and no broad geographic fallback', () => {
  assert.deepEqual(roadJourneys(area('parang'), area('fortune')), [])
  assert.deepEqual(roadJourneys(feuManila, feuTech), [])
  assert.deepEqual(roadJourneys(area('sss'), { ...feuTech, coordinate: [121.2, 14.65] }), [])
  assert.notEqual(matchRoadHub(smMarikina)?.id, 'riverbanks', 'Do not substitute Riverbanks for the highway-side mall')
})

test('road evidence is retained internally; no fabricated geometry, fare or travel total is added', () => {
  const ids = new Set<string>()
  for (const service of roadServices) {
    assert.ok(!ids.has(service.id)); ids.add(service.id)
    assert.ok(service.evidence.every((id) => roadEvidence[id]?.url.startsWith('https://')))
    assert.ok(service.directions.every((direction) => direction.stops.length >= 2 && new Set(direction.stops).size === direction.stops.length && direction.stops.every((id) => roadHubs.some((hub) => hub.id === id))))
  }
  for (const from of roadHubs) for (const to of roadHubs) {
    const journeys = roadJourneys(area(from.id), area(to.id))
    assert.equal(new Set(journeys.map((journey) => journey.id)).size, journeys.length)
    for (const journey of journeys) {
      assert.equal(journey.complete, false)
      assert.ok(!journey.geometry || journey.geometry.features.every((feature) => feature.properties?.source && ['mapped', 'estimated'].includes(feature.properties?.alignment)), 'Only sourced paths or explicitly estimated street corridors may be drawn')
      assert.equal(journey.duration, undefined)
      assert.ok((journey.fare.includes('not yet confirmed') || journey.fare.includes('confirm QCitizen ID / eligibility')) && !journey.fare.includes('₱'))
      assert.ok(journey.sources.length > 0)
    }
  }
})

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { connectionRequests, withWalkingConnections } from '../src/commute/walkingConnections.ts'
import { pilotJourneys, feuTech, cubaoExpo } from '../src/commute/journeys.ts'
import { galaPlaces } from '../src/commute/destinations.ts'
import { railAccess } from '../src/commute/railAccess.ts'
import type { Journey, Place, Coordinate, WalkAnchor } from '../src/commute/types'

const destination = (id: string) => galaPlaces.find((p) => p.id === id)!
const controller = () => new AbortController()
const path = async (a: Place, b: Place): Promise<Journey> => ({ id: 'walk', title: 'Walk', subtitle: '', kind: 'walk', complete: true, status: '', fare: '', geometryLabel: '', distance: 300, duration: 240, geometry: { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [a.coordinate, b.coordinate] } }] }, steps: [], sources: [] })

test('FEU museum and Intramuros rail trips resolve first/last walks to entrance or pedestrian references, not train-stop nodes', () => {
  for (const id of ['spot-fine-arts', 'spot-anthropology', 'spot-natural-history', 'spot-cathedral']) {
    const to = destination(id), journey = pilotJourneys(feuTech, to).find((j) => j.vehicle === 'rail')!
    assert.ok(journey)
    const requests = connectionRequests(journey, feuTech, to)
    assert.equal(requests.length, journey.steps.filter((s) => s.kind === 'walk').length)
    assert.deepEqual(requests[0].from.coordinate, feuTech.coordinate)
    assert.deepEqual(requests.at(-1)!.to.coordinate, to.coordinate)
    for (const step of journey.steps.filter((s) => s.kind === 'rail')) {
      assert.match(step.boarding!.source, /openstreetmap.org\/(node|way)\//)
      assert.match(step.alighting!.source, /openstreetmap.org\/(node|way)\//)
    }
  }
  assert.equal(railAccess('unknown', feuTech.coordinate), undefined)
})

test('mixed road/rail/BGC bus retains separate walking transfers and ride geometries', async () => {
  const to = destination('spot-high-street'), journey = pilotJourneys(cubaoExpo, to).find((j) => j.title.includes('BGC Bus'))!
  const result = await withWalkingConnections(journey, cubaoExpo, to, controller().signal, path)
  assert.ok(result.walking!.mapped >= 3)
  assert.deepEqual(result.geometry!.features.filter((f) => f.properties?.mode !== 'walk'), journey.geometry!.features)
  assert.ok(result.geometry!.features.filter((f) => f.properties?.mode === 'walk').every((f) => f.properties?.alignment === 'routed'))
  assert.equal(result.complete, false)
  assert.equal(result.duration, undefined, 'Walking duration must never become full transit time')
  assert.equal(result.fare, journey.fare)
})

test('unknown UV boarding or missing ride never receives a fabricated walking bridge', async () => {
  const to = destination('spot-riverbanks'), journey = pilotJourneys(feuTech, to).find((j) => j.title.includes('España'))!
  const requests = connectionRequests(journey, feuTech, to)
  assert.equal(requests.length, 1, 'Unknown onward jeep has no exact alighting reference')
  const blank: Journey = { ...journey, geometry: undefined, steps: [{ kind: 'walk', title: '', description: '' }, { kind: 'uv', title: '', description: '' }, { kind: 'arrival', title: '', description: '' }] }
  let calls = 0
  const result = await withWalkingConnections(blank, feuTech, to, controller().signal, async (a,b) => { calls++; return path(a,b) })
  assert.equal(calls, 0)
  assert.equal(result.geometry!.features.length, 0)
  assert.equal(result.walking!.mapped, 0)
})

test('walking failure preserves successful access legs and rejects distant provider snaps', async () => {
  const to = destination('spot-binondo-church'), journey = pilotJourneys(feuTech, to).find((j) => j.id.includes('morayta-divisoria'))!
  let calls = 0
  const partial = await withWalkingConnections(journey, feuTech, to, controller().signal, async (a,b) => { if (++calls === 1) throw Error('quota');return path(a,b) })
  assert.equal(partial.walking!.mapped, 1)
  assert.deepEqual(partial.geometry!.features.filter((f) => f.properties?.mode !== 'walk'), journey.geometry!.features)
  const rejected = await withWalkingConnections(journey, feuTech, to, controller().signal, async (a,b) => path({ ...a, coordinate: [121.4,14.9] },b))
  assert.equal(rejected.walking!.mapped, 0)
})

test('cancelled selections cannot publish any walking paths', async () => {
  const to = destination('spot-binondo-church'), journey = pilotJourneys(feuTech, to).find((j) => j.id.includes('morayta-divisoria'))!, c = controller()
  await assert.rejects(withWalkingConnections(journey, feuTech, to, c.signal, async (a,b) => { c.abort();return path(a,b) }), { name: 'AbortError' })
})

test('walk requests are capped to supported access distances and do not skip unknown adjacent rides', () => {
  const anchor = (coordinate: Coordinate): WalkAnchor => ({ coordinate, label: '', source: '' })
  const journey: Journey = { id:'test', title:'',subtitle:'',kind:'transit',complete:false,fare:'',status:'',geometryLabel:'',sources:[],steps:[{kind:'rail',title:'',description:'',alighting:anchor([120.98,14.60])},{kind:'jeep',title:'',description:''},{kind:'walk',title:'',description:''},{kind:'bus',title:'',description:'',boarding:anchor([120.99,14.61])},{kind:'arrival',title:'',description:''}] }
  assert.equal(connectionRequests(journey, feuTech, cubaoExpo).length, 0)
})

test('only inspected LRT-1 cells expose fares; longer unverified pairs remain unknown', () => {
  const dj: Place = {id:'d-jose',name:'D. Jose',address:'',coordinate:[120.9825,14.6054]}
  const museum = pilotJourneys(dj,destination('spot-natural-history')).find((j)=>j.title==='LRT-1')!
  assert.match(museum.fare,/₱20 beep \/ ₱20 single/)
  const makati = pilotJourneys(feuTech,destination('spot-greenbelt'))
  assert.ok(makati.every((j)=>!j.fare.includes('₱20 beep')))
})

test('all three rail interchanges retain distinct own-station approaches and a requestable transfer', () => {
  for (const [a,b] of [['lrt2-01','lrt1-10'],['lrt2-08','mrt3-04'],['lrt1-19','mrt3-13']]) {
    const first = railAccess(a, [121,14.6])!, second = railAccess(b, first.coordinate)!
    const entry = railAccess(a, second.coordinate)!
    assert.notDeepEqual(entry.coordinate, second.coordinate, `${a} must not inherit ${b}'s entrance`)
    assert.notEqual(entry.source, second.source)
    assert.ok(entry.areaOnly && second.areaOnly, 'Unproven station membership must stay area-only')
    const trip: Journey = { id:'transfer',title:'',subtitle:'',kind:'transit',complete:false,fare:'',status:'',geometryLabel:'',sources:[],steps:[{kind:'rail',title:'',description:'',alighting:entry},{kind:'walk',title:'Change lines',description:''},{kind:'rail',title:'',description:'',boarding:second}] }
    assert.equal(connectionRequests(trip, feuTech, cubaoExpo).length, 1, `${a} → ${b} transfer cannot disappear`)
  }
})

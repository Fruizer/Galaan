import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cubaoExpo, distanceMetres, exampleFrom, exampleTo, pilotJourneys, smMarikina } from '../src/commute/journeys.ts'
import { lrt2Journey } from '../src/commute/railNetwork.ts'
import railNetwork from '../src/commute/data/lrt2-network.json' with { type: 'json' }
import type { Place } from '../src/commute/types.ts'

test('Cubao to Katipunan returns partial transit research, never a complete navigation claim', () => {
  const options = pilotJourneys(exampleFrom, exampleTo)
  assert.ok(options.length >= 2)
  assert.ok(options.every((option) => !option.complete && !option.duration))
  assert.equal(options[0].geometry?.features[0].geometry.type, 'LineString')
  assert.equal(options[1].geometry, undefined, 'Do not invent an unchecked jeep line')
  assert.ok(options[1].fare.includes('not yet confirmed'))
})

test('reverse rail keeps its directional geometry alongside separately supported return jeep services', () => {
  const options = pilotJourneys(exampleTo, exampleFrom)
  assert.ok(options.some((option) => option.vehicle === 'jeep'))
  assert.ok(options[0].steps.some((step) => step.title.includes('Recto-bound')))
  assert.ok(options[0].geometry?.features.every((feature) => String(feature.properties?.source).endsWith('/110410')))
})

test('outside-coverage and same-station journeys are not given fabricated transit legs', () => {
  assert.deepEqual(pilotJourneys({ ...exampleFrom, coordinate: [120.8, 14.6] }, exampleTo), [])
  assert.deepEqual(pilotJourneys(exampleFrom, { ...exampleTo, coordinate: [121.15, 14.67] }), [])
  assert.equal(lrt2Journey(exampleFrom, { ...exampleFrom, coordinate: [121.053, 14.623] }), null)
})

test('SM Marikina → Cubao Expo includes the actual Santolan rail sequence plus the reported jeep option', () => {
  const options = pilotJourneys(smMarikina, cubaoExpo)
  const rail = options.find((option) => option.vehicle === 'rail')!
  const jeep = options.find((option) => option.vehicle === 'jeep')!
  assert.ok(rail && jeep)
  assert.ok(rail.subtitle.includes('Santolan → Araneta Center-Cubao · 3 stops'))
  assert.ok(rail.steps.some((step) => step.title.includes('Recto-bound')))
  assert.ok(rail.steps.some((step) => step.description.includes('Katipunan, Anonas')))
  assert.equal(rail.fare, 'LRT-2: ₱9.50 beep / ₱10 single')
  assert.ok(jeep.steps.some((step) => step.description.includes('Diretso Cubao po?')))
  assert.equal(jeep.geometry, undefined)
  assert.ok(options.every((option) => !option.complete && !option.duration))
})

test('all 13 LRT-2 station references compose continuous adjacent geometry in both directions', () => {
  for (const origin of railNetwork.stations) {
    for (const destination of railNetwork.stations) {
      if (origin.id === destination.id) continue
      const asPlace = (station: typeof origin): Place => ({ id: station.id, name: station.name, address: 'Rail reference only', coordinate: station.coordinate as [number, number] })
      const journey = lrt2Journey(asPlace(origin), asPlace(destination))!
      assert.ok(journey, `${origin.name} → ${destination.name}`)
      assert.equal(journey.geometry?.features.length, Math.abs(origin.sequence - destination.sequence))
      const features = journey.geometry!.features
      for (let index = 1; index < features.length; index++) {
        const prior = features[index - 1].geometry.coordinates
        assert.deepEqual(prior.at(-1), features[index].geometry.coordinates[0], 'Never bridge a missing rail segment')
      }
    }
  }
})

test('unknown rail fares and reverse jeep evidence are not borrowed from the known examples', () => {
  const far = { ...exampleTo, coordinate: [121.1213588, 14.6248348] as [number, number] }
  const journey = lrt2Journey(exampleFrom, far)!
  assert.ok(journey.fare.includes('not yet confirmed'))
  assert.ok(!pilotJourneys(cubaoExpo, smMarikina).some((option) => option.id === 'sm-marikina-cubao-jeep'))
})

test('UP journeys disclose the missing jeep connection without fabricating geometry or a total fare', () => {
  const up: Place = { id: 'up-test', name: 'UP destination', address: 'Campus area for coverage test', coordinate: [121.065, 14.655] }
  const options = pilotJourneys(exampleFrom, up)
  assert.equal(options.length, 2)
  assert.ok(options[0].fare.includes('unconfirmed'))
  assert.ok(options.every((option) => option.steps.some((step) => step.caution?.includes('does not guarantee entry'))))
})

test('distance uses geographic metres, including identical locations', () => {
  assert.equal(distanceMetres(exampleFrom.coordinate, exampleFrom.coordinate), 0)
  assert.ok(distanceMetres(exampleFrom.coordinate, exampleTo.coordinate) > 2000)
  assert.ok(distanceMetres(exampleFrom.coordinate, exampleTo.coordinate) < 2600)
})

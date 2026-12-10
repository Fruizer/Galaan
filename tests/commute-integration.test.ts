import assert from 'node:assert/strict'
import { test } from 'node:test'
import { destinationFromGala, sectionFromHash } from '../src/commute/integration.ts'

test('Commute has a reloadable hash route without private locations in the URL', () => {
  assert.equal(sectionFromHash('#commute'), 'commute')
  assert.equal(sectionFromHash('#home'), 'calendar')
  assert.equal(sectionFromHash(''), 'calendar')
  assert.equal(sectionFromHash('#unknown'), 'calendar')
})

test('a gala handoff pre-fills place search text but never invents a selected coordinate', () => {
  const target = destinationFromGala({ id: 'gala-123', title: 'Art afternoon', venue: 'Cubao Expo', address: 'General Romulo Avenue, Quezon City' }, 'friends')
  assert.deepEqual(target, { galaId: 'gala-123', circleId: 'friends', title: 'Art afternoon', query: 'Cubao Expo, General Romulo Avenue, Quezon City' })
  assert.ok(!('coordinate' in target))
  assert.ok(!('from' in target))
})

test('the destination query avoids repeating an address that already includes the venue', () => {
  assert.equal(destinationFromGala({ id: '1', title: 'Gala', venue: 'Cubao Expo', address: 'Cubao Expo, General Romulo Avenue' }, 'circle').query, 'Cubao Expo, General Romulo Avenue')
})

test('Maps links use the venue name without forwarding or resolving the URL', () => {
  assert.equal(destinationFromGala({ id: '1', title: 'Gala', venue: 'Cubao Expo', address: 'https://maps.app.goo.gl/example' }, 'circle').query, 'Cubao Expo')
})

test('address-only and long destinations remain usable without adding personal origin data', () => {
  assert.equal(destinationFromGala({ id: '1', title: 'Gala', venue: ' ', address: 'General Romulo Avenue' }, 'circle').query, 'General Romulo Avenue')
  assert.equal(destinationFromGala({ id: '1', title: 'Gala', venue: 'x'.repeat(500), address: '' }, 'circle').query.length, 250)
})

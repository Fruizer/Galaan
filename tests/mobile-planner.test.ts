import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mobileDate, mobileDateKey, mobilePlannerGroups, mobileWeekDates } from '../src/components/mobilePlannerData.ts'
import type { Gala } from '../src/types/index.ts'

function gala(id: string, date: string, callTime = '6:00 PM', going = 0): Gala {
  return { id, date, callTime, title: id, vibe: 'Hangout', gcTime: '6:30 PM', venue: 'Public meeting place', address: '', notes: '', quorum: 2, createdBy: 'a', expenses: [], rsvps: Array.from({ length: going }, (_, index) => ({ memberId: `${index}`, status: 'going' })) }
}

test('up next excludes past galas without duplicating them across this month and the archive', () => {
  const rows = [gala('past', '2026-12-08'), gala('today', '2026-12-12'), gala('next-month', '2027-01-03')]
  const result = mobilePlannerGroups(rows, '2026-12-12', mobileDate('2026-12-01'), null, 'all')
  assert.deepEqual(result.current.map((item) => item.id), ['today'])
  assert.deepEqual(result.future.map(([month, items]) => [month, items.map((item) => item.id)]), [['2027-01', ['next-month']]])
  assert.deepEqual(result.past.flatMap(([, items]) => items.map((item) => item.id)), ['past'])
  assert.equal(result.upcomingCount, 2)
  assert.equal(rows.length, 3)
})

test('the seven-day strip crosses December into January without shifting local dates', () => {
  const dates = mobileWeekDates(mobileDate('2026-12-01'), '2026-12-29', null).map(mobileDateKey)
  assert.deepEqual(dates, ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'])
})

test('selecting a cross-month date in the week strip still shows its gala', () => {
  const result = mobilePlannerGroups([gala('jan', '2027-01-02'), gala('other', '2027-01-03')], '2026-12-29', mobileDate('2026-12-01'), '2027-01-02', 'all')
  assert.equal(result.upcomingCount, 1)
  assert.deepEqual(result.future.flatMap(([, rows]) => rows.map((row) => row.id)), ['jan'])
  assert.equal(result.pastCount, 0)
})

test('a chosen past day narrows the archive to that day instead of all previous galas', () => {
  const result = mobilePlannerGroups([gala('selected', '2026-12-10'), gala('other-past', '2026-12-09'), gala('future', '2026-12-20')], '2026-12-12', mobileDate('2026-12-01'), '2026-12-10', 'all')
  assert.equal(result.upcomingCount, 0)
  assert.equal(result.pastCount, 1)
  assert.deepEqual(result.past.flatMap(([, rows]) => rows.map((row) => row.id)), ['selected'])
})

test('quorum filters count confirmed RSVPs, not maybe or not-going responses', () => {
  const drawing = gala('drawing', '2026-12-13', '6:00 PM', 1)
  drawing.rsvps.push({ memberId: 'maybe', status: 'maybe' }, { memberId: 'no', status: 'not-going' })
  const ready = gala('ready', '2026-12-14', '6:00 PM', 2)
  const colored = mobilePlannerGroups([drawing, ready], '2026-12-12', mobileDate('2026-12-01'), null, 'color')
  const pending = mobilePlannerGroups([drawing, ready], '2026-12-12', mobileDate('2026-12-01'), null, 'drawing')
  assert.deepEqual(colored.current.map((row) => row.id), ['ready'])
  assert.deepEqual(pending.current.map((row) => row.id), ['drawing'])
})

test('same-day galas sort by meet-up time, including midnight and noon', () => {
  const rows = [gala('evening', '2026-12-13', '6:00 PM'), gala('noon', '2026-12-13', '12:00 PM'), gala('morning', '2026-12-13', '9:30 AM'), gala('midnight', '2026-12-13', '12:00 AM')]
  const result = mobilePlannerGroups(rows, '2026-12-12', mobileDate('2026-12-01'), null, 'all')
  assert.deepEqual(result.current.map((row) => row.id), ['midnight', 'morning', 'noon', 'evening'])
  assert.deepEqual(rows.map((row) => row.id), ['evening', 'noon', 'morning', 'midnight'])
})

test('a date chosen in full month view remains visible after collapsing to a week', () => {
  const dates = mobileWeekDates(mobileDate('2026-12-01'), '2026-12-12', '2026-12-26').map(mobileDateKey)
  assert.equal(dates.length, 7)
  assert.ok(dates.includes('2026-12-26'))
})

test('month navigation omits earlier future months and keeps the local date key stable', () => {
  const result = mobilePlannerGroups([gala('dec', '2026-12-20'), gala('jan', '2027-01-02'), gala('feb', '2027-02-01')], '2026-12-12', mobileDate('2027-01-01'), null, 'all')
  assert.deepEqual(result.current.map((row) => row.id), ['jan'])
  assert.deepEqual(result.future.map(([month]) => month), ['2027-02'])
  assert.equal(mobileDateKey(mobileDate('2027-01-01')), '2027-01-01')
})

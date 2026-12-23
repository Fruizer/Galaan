import type { Gala } from '../types/index.ts'

export type MobileGalaFilter = 'all' | 'drawing' | 'color'

export function mobileDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function mobileDate(value: string) {
  // Date-only strings must stay on the viewer's local calendar day.
  return new Date(`${value}T12:00:00`)
}

export function galaHasQuorum(gala: Gala) {
  return gala.rsvps.filter((rsvp) => rsvp.status === 'going').length >= gala.quorum
}

function callMinutes(value: string) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(value.trim())
  if (!match) return 24 * 60
  const hour = match[3] ? Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0) : Number(match[1])
  return hour * 60 + Number(match[2])
}

export function mobileWeekDates(month: Date, today: string, selectedDate: string | null) {
  const monthKey = mobileDateKey(month).slice(0, 7)
  const base = today.startsWith(monthKey) ? mobileDate(today) : new Date(month.getFullYear(), month.getMonth(), 1, 12)
  const end = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 6, 12)
  let start = base
  if (selectedDate && (selectedDate < mobileDateKey(base) || selectedDate > mobileDateKey(end))) {
    const selected = mobileDate(selectedDate)
    start = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate() - selected.getDay(), 12)
  }
  return Array.from({ length: 7 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index, 12))
}

export function mobilePlannerGroups(galas: Gala[], today: string, month: Date, selectedDate: string | null, filter: MobileGalaFilter) {
  const monthKey = mobileDateKey(month).slice(0, 7)
  const matches = (gala: Gala) => filter === 'all' || (filter === 'color' ? galaHasQuorum(gala) : !galaHasQuorum(gala))
  const sorted = galas.filter(matches).sort((a, b) => a.date.localeCompare(b.date) || callMinutes(a.callTime) - callMinutes(b.callTime) || a.title.localeCompare(b.title))
  const upcoming = sorted.filter((gala) => gala.date >= today && (selectedDate ? gala.date === selectedDate : gala.date.slice(0, 7) >= monthKey))
  const current = upcoming.filter((gala) => gala.date.startsWith(monthKey))
  const future = new Map<string, Gala[]>()
  upcoming.filter((gala) => !gala.date.startsWith(monthKey)).forEach((gala) => {
    const key = gala.date.slice(0, 7)
    future.set(key, [...(future.get(key) ?? []), gala])
  })
  const past = new Map<string, Gala[]>()
  sorted.filter((gala) => gala.date < today && (!selectedDate || gala.date === selectedDate)).reverse().forEach((gala) => {
    const key = gala.date.slice(0, 7)
    past.set(key, [...(past.get(key) ?? []), gala])
  })
  return { current, future: [...future.entries()], past: [...past.entries()], upcomingCount: upcoming.length, pastCount: [...past.values()].reduce((sum, group) => sum + group.length, 0) }
}

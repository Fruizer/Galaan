import type { Gala } from '../types'

export type AppSection = 'calendar' | 'commute'
export type GalaDestination = { galaId: string; circleId: string; title: string; query: string }

export function sectionFromHash(hash: string): AppSection {
  return hash === '#commute' ? 'commute' : 'calendar'
}

export function destinationFromGala(gala: Pick<Gala, 'id' | 'title' | 'venue' | 'address'>, circleId: string): GalaDestination {
  const venue = gala.venue.trim()
  const address = gala.address.trim()
  // A saved Maps URL isn't an address we can geocode. Use the venue in that case;
  // never resolve third-party short links or guess a pin from the first match.
  const usableAddress = /^https?:\/\//i.test(address) ? '' : address
  const query = usableAddress && !usableAddress.toLocaleLowerCase().includes(venue.toLocaleLowerCase())
    ? [venue, usableAddress].filter(Boolean).join(', ')
    : usableAddress || venue
  return { galaId: gala.id, circleId, title: gala.title, query: query.slice(0, 250) }
}

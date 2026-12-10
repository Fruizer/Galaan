import access from './data/rail-access.json' with { type: 'json' }
import { distanceMetres } from './geography.ts'
import type { Coordinate, WalkAnchor } from './types'

export function railAccess(station: string, toward: Coordinate): WalkAnchor | undefined {
  const choices = (access.stations as unknown as Record<string, WalkAnchor[]>)[station] ?? []
  return [...choices].sort((a, b) => distanceMetres(a.coordinate, toward) - distanceMetres(b.coordinate, toward))[0]
}

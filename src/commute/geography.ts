import type { Coordinate } from './types'

export function distanceMetres(a: Coordinate, b: Coordinate) {
  const radians = (n: number) => n * Math.PI / 180
  const lat = radians(b[1] - a[1]), lon = radians(b[0] - a[0])
  const h = Math.sin(lat / 2) ** 2 + Math.cos(radians(a[1])) * Math.cos(radians(b[1])) * Math.sin(lon / 2) ** 2
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)))
}

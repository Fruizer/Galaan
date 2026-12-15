import type { Coordinate, Journey, Place, RouteGeometry } from './types'

export type JourneyMapFocus = { label: string; geometry: RouteGeometry; points: Coordinate[]; areaOnly: boolean }

export function journeyRideCount(journey: Journey) {
  return journey.steps.filter((step) => step.kind !== 'walk' && step.kind !== 'arrival').length
}

export function journeyStepFocus(journey: Journey, index: number, from: Place | null, to: Place | null): JourneyMapFocus | null {
  const step = journey.steps[index]
  if (!step) return null
  const rides = journey.steps.filter((item) => item.kind !== 'walk' && item.kind !== 'arrival')
  const features = journey.geometry?.features ?? []
  // Walking connections are tagged with the actual instruction they belong to.
  // Do not assign an entire walking route to an individual turn without geometry.
  const geometry: RouteGeometry = { type: 'FeatureCollection', features: features.filter((feature) => {
    if (step.kind === 'walk' || step.kind === 'arrival') return feature.properties?.connection_step === index
    if (feature.properties?.mode === 'walk') return false
    if (rides.length === 1) return true
    if (step.kind === 'rail') {
      const name = step.title.match(/(LRT)[ -]?([12])|(MRT)[ -]?(3)/i)
      const line = name ? `${(name[1] ?? name[3]).toLowerCase()}${name[2] ?? name[4]}` : ''
      return Boolean(line && feature.properties?.line === line)
    }
    return false
  }) }
  const anchors = [step.boarding, step.alighting].filter((anchor) => anchor !== undefined)
  const points = anchors.map((anchor) => anchor.coordinate)
  if (!points.length && (step.kind === 'walk' || step.kind === 'arrival')) {
    const nextRide = journey.steps.slice(index + 1).find((item) => item.boarding)
    const previousRide = journey.steps.slice(0, index).reverse().find((item) => item.alighting)
    if (index === 0 && from) points.push(from.coordinate)
    if (nextRide?.boarding) points.push(nextRide.boarding.coordinate)
    if (previousRide?.alighting) points.push(previousRide.alighting.coordinate)
    if (index === journey.steps.length - 1 && to) points.push(to.coordinate)
  }
  if (!geometry.features.length && !points.length) return null
  return { label: step.title, geometry, points, areaOnly: anchors.some((anchor) => anchor.areaOnly) || !geometry.features.length }
}

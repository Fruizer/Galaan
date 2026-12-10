import type { Journey } from './types'

export function mapPathState(journey: Journey | null) {
  const features = journey?.geometry?.features ?? []
  const walking = features.some((feature) => feature.properties?.mode === 'walk')
  const rides = features.some((feature) => feature.properties?.mode !== 'walk' && feature.properties?.alignment !== 'estimated')
  const approximate = features.some((feature) => feature.properties?.alignment === 'estimated')
  const partial = journey?.pathCoverage === 'partial'
  const label = !features.length ? 'Directions only · path not mapped' : partial ? (approximate ? 'Partial map path · includes an approximate corridor' : 'Partial map path · some sections missing') : approximate ? 'Approximate road path' : 'Map path available'
  return { approximate, partial, label: walking && journey?.kind === 'transit' ? `${label} · walking shown` : label, walking, rides }
}

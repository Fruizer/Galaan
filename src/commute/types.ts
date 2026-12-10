import type { FeatureCollection, LineString, MultiLineString } from 'geojson'

export type Coordinate = [longitude: number, latitude: number]
export type Place = { id: string; name: string; address: string; coordinate: Coordinate; kind?: 'reference' | 'pin' | 'location' }
export type Endpoint = 'from' | 'to'
export type RouteGeometry = FeatureCollection<LineString | MultiLineString>
export type Evidence = { title: string; url: string }
export type TransitVehicle = 'rail' | 'jeep' | 'modern-jeep' | 'uv' | 'bus' | 'e-trike'
export type WalkAnchor = { coordinate: Coordinate; label: string; source: string; areaOnly?: boolean }
export type JourneyStep = { title: string; description: string; caution?: string; kind: 'walk' | TransitVehicle | 'arrival'; boarding?: WalkAnchor; alighting?: WalkAnchor }
export type Journey = {
  id: string
  title: string
  subtitle: string
  kind: 'walk' | 'transit'
  vehicle?: TransitVehicle
  vehicles?: TransitVehicle[]
  routeLabels?: string[]
  status: string
  complete: boolean
  fare: string
  duration?: number
  distance?: number
  geometry?: RouteGeometry
  pathCoverage?: 'mapped' | 'approximate' | 'partial'
  geometryLabel: string
  steps: JourneyStep[]
  sources: Evidence[]
  evidenceNote?: string
  walking?: { mapped: number; total: number; distance: number; duration: number }
}

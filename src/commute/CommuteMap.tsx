import { useEffect, useRef, useState } from 'react'
import { Maximize2, MapPinned } from 'lucide-react'
import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as LibreMap, Marker } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Coordinate, Endpoint, Journey, Place } from './types'
import { mapPathState } from './mapPresentation'
import type { JourneyMapFocus } from './mobileJourney'
import { canvasPadding, type MapInsets } from './mapViewport'

maplibregl.setWorkerUrl(workerUrl)
type Props = { from: Place | null; to: Place | null; journey: Journey | null; picking: Endpoint | null; dark: boolean; onPick: (endpoint: Endpoint, coordinate: Coordinate) => void; compact?: boolean; focus?: JourneyMapFocus | null; concealed?: boolean; viewportInsets?: MapInsets; onFit?: () => void }
const empty = { type: 'FeatureCollection' as const, features: [] }

function fit(map: LibreMap, from: Place | null, to: Place | null, journey: Journey | null, focus?: JourneyMapFocus | null, viewportInsets?: MapInsets) {
  const bounds = new maplibregl.LngLatBounds()
  if (from && !focus) bounds.extend(from.coordinate)
  if (to && !focus) bounds.extend(to.coordinate)
  for (const point of focus?.points ?? []) bounds.extend(point)
  for (const feature of (focus ? focus.geometry.features : journey?.geometry?.features) ?? []) {
    const lines = feature.geometry.type === 'LineString' ? [feature.geometry.coordinates] : feature.geometry.coordinates
    for (const line of lines) for (const point of line) bounds.extend(point as Coordinate)
  }
  const { clientWidth: width, clientHeight: height } = map.getContainer()
  const surface = map.getContainer().parentElement
  const surfaceTop = surface?.getBoundingClientRect().top ?? 0
  const caption = surface?.querySelector('.cb-map-caption')?.getBoundingClientRect()
  const attribution = surface?.querySelector('.maplibregl-ctrl-attrib')?.getBoundingClientRect()
  const top = caption ? caption.bottom - surfaceTop + 24 : 28
  const bottom = attribution ? height - (attribution.top - surfaceTop) + 25 : 40
  const padding = viewportInsets
    ? canvasPadding(width, height, { ...viewportInsets, top: Math.max(top, viewportInsets.top), bottom: Math.max(bottom, viewportInsets.bottom) })
    : { top: Math.min(top, height * .45), right: Math.min(48, width * .13), bottom: Math.min(bottom, height * .35), left: Math.min(48, width * .13) }
  if (!bounds.isEmpty() && width > 0 && height > 0) map.fitBounds(bounds, { padding, maxZoom: 15.5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 350 })
}

export function CommuteMap({ from, to, journey, picking, dark, onPick, compact = false, focus = null, concealed = false, viewportInsets, onFit }: Props) {
  const pathState = mapPathState(journey)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<LibreMap | null>(null)
  const markers = useRef<Marker[]>([])
  const latest = useRef({ from, to, journey, picking, onPick, dark, focus, viewportInsets })
  useEffect(() => { latest.current = { from, to, journey, picking, onPick, dark, focus, viewportInsets } }, [from, to, journey, picking, onPick, dark, focus, viewportInsets])
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!container.current) return
    let instance: LibreMap
    try {
      instance = new maplibregl.Map({ container: container.current, style: 'https://tiles.openfreemap.org/styles/liberty', center: [121.062, 14.635], zoom: 13.3, attributionControl: { compact: true }, maxZoom: 19, minZoom: 5 })
      map.current = instance
    } catch { queueMicrotask(() => setFailed(true)); return }
    instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    const timeout = window.setTimeout(() => { if (!instance.loaded()) setFailed(true) }, 20000)
    instance.on('load', () => {
      clearTimeout(timeout); setReady(true); setFailed(false)
      instance.addSource('journey', { type: 'geojson', data: empty })
      instance.addLayer({ id: 'journey-outline', type: 'line', source: 'journey', filter: ['all', ['!=', ['get', 'alignment'], 'estimated'], ['!=', ['get', 'mode'], 'walk']], paint: { 'line-color': '#fffdf8', 'line-width': 9 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      instance.addLayer({ id: 'journey-line', type: 'line', source: 'journey', filter: ['all', ['!=', ['get', 'alignment'], 'estimated'], ['!=', ['get', 'mode'], 'walk']], paint: { 'line-color': '#3e6749', 'line-width': 5 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      instance.addLayer({ id: 'journey-corridor', type: 'line', source: 'journey', filter: ['==', ['get', 'alignment'], 'estimated'], paint: { 'line-color': '#3e6749', 'line-width': 5, 'line-dasharray': [2, 1.5] }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      instance.addLayer({ id: 'journey-walk', type: 'line', source: 'journey', filter: ['==', ['get', 'mode'], 'walk'], paint: { 'line-color': '#ba4c36', 'line-width': 4, 'line-dasharray': [1, 1.7] }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      instance.addSource('journey-focus', { type: 'geojson', data: empty })
      instance.addLayer({ id: 'focus-ride', type: 'line', source: 'journey-focus', filter: ['all', ['!=', ['get', 'mode'], 'walk'], ['!=', ['get', 'alignment'], 'estimated']], paint: { 'line-color': '#3e6749', 'line-width': 8 }, layout: { 'line-cap': 'round', 'line-join': 'round' } })
      // Preserve the base line's physical dash lengths when widening a segment.
      instance.addLayer({ id: 'focus-approximate', type: 'line', source: 'journey-focus', filter: ['==', ['get', 'alignment'], 'estimated'], paint: { 'line-color': '#3e6749', 'line-width': 8, 'line-dasharray': [1.25, .9375] }, layout: { 'line-cap': 'butt', 'line-join': 'round' } })
      instance.addLayer({ id: 'focus-walk', type: 'line', source: 'journey-focus', filter: ['==', ['get', 'mode'], 'walk'], paint: { 'line-color': '#ba4c36', 'line-width': 7, 'line-dasharray': [4 / 7, 6.8 / 7] }, layout: { 'line-cap': 'butt', 'line-join': 'round' } })
      const current = latest.current
      ;(instance.getSource('journey') as GeoJSONSource).setData(current.journey?.geometry ?? empty)
      ;(instance.getSource('journey-focus') as GeoJSONSource).setData(current.focus?.geometry ?? empty)
      fit(instance, current.from, current.to, current.journey, current.focus, current.viewportInsets)
      const attribution = instance.getContainer().querySelector('.maplibregl-ctrl-attrib')
      if (attribution) resize.observe(attribution)
    })
    instance.on('click', (event) => { const { picking: target, onPick: callback } = latest.current; if (target) callback(target, [event.lngLat.lng, event.lngLat.lat]) })
    const resize = new ResizeObserver(() => {
      instance.resize()
      if (instance.getSource('journey')) { const current = latest.current; fit(instance, current.from, current.to, current.journey, current.focus, current.viewportInsets) }
    })
    resize.observe(container.current)
    return () => { clearTimeout(timeout); resize.disconnect(); markers.current.forEach((marker) => marker.remove()); markers.current = []; instance.remove(); map.current = null }
  }, [attempt])

  useEffect(() => {
    if (!map.current || !ready) return
    const instance = map.current
    markers.current.forEach((marker) => marker.remove())
    markers.current = []
    for (const [target, place] of [['from', from], ['to', to]] as const) {
      if (!place) continue
      const element = document.createElement('div')
      element.className = `cb-map-marker cb-marker-${target}`
      element.textContent = target === 'from' ? 'A' : 'B'
      element.setAttribute('role', 'img'); element.setAttribute('aria-label', `${target === 'from' ? 'Starting place' : 'Destination'}: ${place.name}`)
      const marker = new maplibregl.Marker({ element, draggable: true }).setLngLat(place.coordinate).addTo(instance)
      marker.on('dragend', () => { const position = marker.getLngLat(); latest.current.onPick(target, [position.lng, position.lat]) })
      markers.current.push(marker)
    }
    ;(instance.getSource('journey') as GeoJSONSource)?.setData(journey?.geometry ?? empty)
    instance.setPaintProperty('journey-line', 'line-color', journey?.kind === 'walk' ? '#a34432' : '#3e6749')
    fit(instance, from, to, journey, undefined, latest.current.viewportInsets)
  }, [from, to, journey, ready])

  useEffect(() => {
    if (!compact || !map.current || !ready) return
    ;(map.current.getSource('journey-focus') as GeoJSONSource)?.setData(focus?.geometry ?? empty)
    fit(map.current, from, to, journey, focus, viewportInsets)
  }, [compact, focus, from, to, journey, ready, viewportInsets])

  useEffect(() => { if (map.current) map.current.getCanvas().style.cursor = picking ? 'crosshair' : '' }, [picking, ready])

  return <section className={`cb-map ${dark ? 'cb-map-dark' : ''}${compact ? ' cb-map-compact' : ''}`} aria-label="Journey map" aria-hidden={concealed || undefined} inert={concealed}>
    <div ref={container} className="cb-map-canvas" />
    {!ready && !failed && <div className="cb-map-loading" role="status">Loading the street map…</div>}
    {failed && <div className="cb-map-failure" role="alert"><MapPinned size={26} /><strong>The map couldn’t load.</strong><p>Check your internet connection. Route details and address search are still available.</p><button type="button" className="cb-secondary" onClick={() => { setFailed(false); setReady(false); setAttempt((n) => n + 1) }}>Retry map</button></div>}
    {(picking || journey) && <div className={`cb-map-caption${picking ? ' cb-caption-picking' : ''}`}>{!journey?.geometry?.features.length && <MapPinned size={18} />}<div>{(!compact || picking || !journey?.geometry?.features.length) && <strong>{picking ? `Choose your ${picking === 'from' ? 'starting point' : 'destination'}` : compact ? 'Directions only · path not mapped' : journey?.title}</strong>}{!compact && <small>{picking ? 'Tap the map to place a pin. You can drag it to adjust.' : journey?.geometryLabel}</small>}{!picking && Boolean(journey?.geometry?.features.length) && <div className="cb-map-legend">{pathState.partial && <span>Partial route</span>}{pathState.rides && <span><i className="cb-line-key" />Ride</span>}{pathState.approximate && <span><i className="cb-line-key cb-estimated-key" />Approximate ride</span>}{pathState.walking && <span><i className="cb-line-key cb-walking-key" />Walking</span>}</div>}</div></div>}
    <button className="cb-fit" type="button" aria-label="Fit journey on map" disabled={!ready || (!from && !to)} onClick={() => { onFit?.(); if (map.current) fit(map.current, from, to, journey, onFit ? null : focus, viewportInsets) }}><Maximize2 size={18} /></button>
  </section>
}

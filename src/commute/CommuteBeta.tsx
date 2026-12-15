import { useEffect, useRef, useState } from 'react'
import { ArrowDownUp, ArrowLeft, ArrowRight, BusFront, Check, ChevronDown, ChevronUp, CircleHelp, Download, Footprints, LocateFixed, MapPin, MessageSquare, Moon, Navigation, RotateCcw, Sun, TrainFront, X } from 'lucide-react'
import { CommuteMap } from './CommuteMap'
import { PlaceField } from './PlaceField'
import { hasGeoapifyKey, walkingJourney } from './geoapify'
import { distanceMetres, pilotJourneys } from './journeys'
import { destinationAreas, galaPlaces } from './destinations'
import { withWalkingConnections } from './walkingConnections'
import { mapPathState } from './mapPresentation'
import { MobileCommuteView } from './MobileCommuteView'
import type { MobileCommutePhase } from './MobileCommuteView'
import { useCommuteLayout } from './useCommuteLayout'
import type { Coordinate, Endpoint, Journey, Place } from './types'
import type { GalaDestination } from './integration'
import './commute.css'

type Feedback = { date: string; route: string; category: string; note: string }
function initialTheme() {
  try { return (localStorage.getItem('galaan-commute-theme-v1') ?? localStorage.getItem('galaan-theme-v1')) === 'dark' } catch { return false }
}
function readFeedback(): Feedback[] {
  try { const value = JSON.parse(localStorage.getItem('galaan-commute-feedback-v1') ?? '[]'); return Array.isArray(value) ? value.slice(-50) : [] } catch { return [] }
}
function stepIcon(kind: string) { return kind === 'rail' ? <TrainFront size={18} /> : ['jeep', 'modern-jeep', 'uv', 'bus', 'e-trike'].includes(kind) ? <BusFront size={18} /> : kind === 'arrival' ? <MapPin size={18} /> : <Footprints size={18} /> }
function formatDistance(metres: number) { return metres < 1000 ? `${Math.round(metres)} m` : `${(metres / 1000).toFixed(1)} km` }

type Props = { embedded?: boolean; theme?: 'light' | 'dark'; destination?: GalaDestination | null; onHome?: () => void; onBackToGala?: () => void }

export function CommuteBeta({ embedded = false, theme, destination, onHome, onBackToGala }: Props) {
  const mobile = useCommuteLayout()
  const [mobilePhase, setMobilePhase] = useState<MobileCommutePhase>('places')
  const [localDark, setDark] = useState(initialTheme)
  const dark = theme ? theme === 'dark' : localDark
  const [from, setFrom] = useState<Place | null>(null)
  const [to, setTo] = useState<Place | null>(null)
  const [picking, setPicking] = useState<Endpoint | null>(null)
  const [journeys, setJourneys] = useState<Journey[]>([])
  const [selected, setSelected] = useState('')
  const [filter, setFilter] = useState<'all' | 'transit' | 'walk'>('all')
  const [searched, setSearched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [walkError, setWalkError] = useState('')
  const [locating, setLocating] = useState(false)
  const [sheetExpanded, setSheetExpanded] = useState(true)
  const [showDetails, setShowDetails] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showPlaces, setShowPlaces] = useState(false)
  const [placeArea, setPlaceArea] = useState(destinationAreas[0])
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedback, setFeedback] = useState(readFeedback)
  const [feedbackNote, setFeedbackNote] = useState('')
  const [feedbackCategory, setFeedbackCategory] = useState('Boarding point')
  const [feedbackStatus, setFeedbackStatus] = useState('')
  const request = useRef<AbortController | null>(null)
  const locationVersion = useRef(0)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const plannerForm = useRef<HTMLFormElement>(null)
  const baseChosen = journeys.find((journey) => journey.id === selected) ?? null
  const [connections, setConnections] = useState<{ key: string; journey: Journey } | null>(null)
  const walkingCache = useRef(new Map<string, Journey>())
  const connectionKey = baseChosen && from && to ? `${baseChosen.id}:${from.coordinate.join(',')}:${to.coordinate.join(',')}` : ''
  const chosen = connections?.key === connectionKey ? connections.journey : baseChosen
  const connectionsBusy = baseChosen?.kind === 'transit' && connections?.key !== connectionKey
  useEffect(() => {
    if (!baseChosen || baseChosen.kind !== 'transit' || !from || !to) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      void withWalkingConnections(baseChosen, from, to, controller.signal, async (a, b, signal) => {
        const key = `${a.coordinate.join(',')}|${b.coordinate.join(',')}`
        const cached = walkingCache.current.get(key)
        if (cached) return cached
        const path = await walkingJourney(a, b, signal)
        if (!signal.aborted) {
          if (walkingCache.current.size >= 40) walkingCache.current.delete(walkingCache.current.keys().next().value!)
          walkingCache.current.set(key, path)
        }
        return path
      }).then((journey) => { if (!controller.signal.aborted) setConnections({ key: connectionKey, journey }) }).catch(() => { /* Cancelled selections cannot replace the current route. */ })
    }, 180)
    return () => { clearTimeout(timer); controller.abort() }
  }, [baseChosen, from, to, connectionKey])
  const visible = journeys.filter((journey) => filter === 'all' || journey.kind === filter)
  const transitCount = journeys.filter((journey) => journey.kind === 'transit').length
  const walkingLimitNote = transitCount > 0 && from && to && distanceMetres(from.coordinate, to.coordinate) > 12000

  useEffect(() => {
    if (embedded) return
    const meta = document.querySelector('meta[name="theme-color"]')
    const previousColor = meta?.getAttribute('content')
    meta?.setAttribute('content', dark ? '#202622' : '#fbf8f0')
    try { localStorage.setItem('galaan-commute-theme-v1', dark ? 'dark' : 'light') } catch { /* Theme remains usable without storage. */ }
    return () => { if (previousColor) meta?.setAttribute('content', previousColor) }
  }, [dark, embedded])
  useEffect(() => () => { request.current?.abort(); locationVersion.current++ }, [])

  function invalidate() {
    request.current?.abort(); locationVersion.current++; setLocating(false); setBusy(false); setJourneys([]); setSelected(''); setSearched(false); setError(''); setWalkError(''); setShowDetails(false)
    setMobilePhase('places')
  }
  function updatePlace(target: Endpoint, place: Place | null) { invalidate(); if (target === 'from') setFrom(place); else setTo(place) }
  function pin(target: Endpoint, coordinate: Coordinate) {
    if (coordinate[0] < 116 || coordinate[0] > 127 || coordinate[1] < 4 || coordinate[1] > 22) { setError('This beta supports Philippine places. Choose a pin in the Philippines.'); return }
    const name = `${target === 'from' ? 'Starting' : 'Destination'} pin`
    updatePlace(target, { id: `pin-${coordinate.join(',')}`, name, address: `${coordinate[1].toFixed(5)}, ${coordinate[0].toFixed(5)} · check the entrance and sidewalk`, coordinate, kind: 'pin' }); setPicking(null)
  }
  function locate() {
    if (!navigator.geolocation) { setError('Location isn’t available in this browser. Search a place or choose a map pin.'); return }
    const version = ++locationVersion.current
    setLocating(true); setError('')
    navigator.geolocation.getCurrentPosition((position) => {
      if (version !== locationVersion.current) return
      const coordinate: Coordinate = [position.coords.longitude, position.coords.latitude]
      if (coordinate[0] < 116 || coordinate[0] > 127 || coordinate[1] < 4 || coordinate[1] > 22) { setLocating(false); setError('Your location is outside this Philippine beta. Search a Philippine starting place instead.'); return }
      updatePlace('from', { id: 'current-location', name: 'My current location', address: `Device estimate · accurate to about ${Math.round(position.coords.accuracy)} m; adjust the pin if needed`, coordinate, kind: 'location' })
    }, (event) => { if (version === locationVersion.current) { setLocating(false); setError(event.code === 1 ? 'Location permission wasn’t granted. You can still search or choose a pin.' : 'Couldn’t get your location. Try again or choose a pin.') } }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 })
  }
  async function findRoutes() {
    if (!from || !to) { setError('Choose a matching place from each search list, or place both pins on the map.'); return }
    if (distanceMetres(from.coordinate, to.coordinate) < 35) { setError('These places are very close together. Move a pin to the actual starting point or destination.'); return }
    request.current?.abort()
    const controller = new AbortController(); request.current = controller
    const transit = pilotJourneys(from, to)
    setPicking(null); setFilter('all'); setJourneys(transit); setSelected(transit[0]?.id ?? ''); setSearched(true); setBusy(true); setError(''); setWalkError(''); setShowDetails(false); setSheetExpanded(true)
    setMobilePhase('options')
    if (distanceMetres(from.coordinate, to.coordinate) > 12000) {
      setWalkError(transit.length ? 'Transit options are available. Walking-only routes aren’t requested for trips over 12 km in this beta.' : 'No transit match yet for these places. Walking-only routes are limited to trips within 12 km in this beta.'); setBusy(false); resultsHeading.current?.focus(); return
    }
    try {
      const walk = await walkingJourney(from, to, controller.signal)
      if (!controller.signal.aborted) { setJourneys([...transit, walk]); setSelected((current) => current || walk.id) }
    } catch (event) {
      if (!controller.signal.aborted) setWalkError(event instanceof Error ? event.message : 'Walking directions couldn’t load. Try again.')
    } finally { if (!controller.signal.aborted) { setBusy(false); resultsHeading.current?.focus() } }
  }
  function saveFeedback() {
    if (!feedbackNote.trim()) return
    const next = [...feedback, { date: new Date().toISOString(), route: chosen?.id ?? 'general', category: feedbackCategory, note: feedbackNote.trim() }].slice(-50)
    setFeedback(next); setFeedbackNote('')
    try { localStorage.setItem('galaan-commute-feedback-v1', JSON.stringify(next)); setFeedbackStatus('Saved on this device. Export your notes when you’re ready to share them.') } catch { setFeedbackStatus('Saved for this session only. Export now to keep your notes.') }
  }
  function exportFeedback() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ beta: 'Galaan Commute', feedback }, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'galaan-commute-feedback.json'; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const mapJourney = chosen && (filter === 'all' || chosen.kind === filter) ? chosen : null

  if (mobile) return <MobileCommuteView phase={mobilePhase} onPhase={setMobilePhase} from={from} to={to} picking={picking} onPick={pin} onCancelPin={() => setPicking(null)}
    dark={dark} onTheme={embedded ? undefined : () => setDark(!dark)} onHome={onHome} journeys={journeys} chosen={mapJourney} busy={busy} connectionsBusy={connectionsBusy}
    filter={filter} onFilter={(value) => { setFilter(value); setSelected(journeys.find((route) => value === 'all' || route.kind === value)?.id ?? '') }} onSelect={setSelected} onRefresh={() => void findRoutes()}
    error={error} walkError={walkError} walkingLimitNote={Boolean(walkingLimitNote)}
    planner={<>
      {destination && <div className="cb-gala-context"><strong>To {destination.title}</strong><p>Choose the matching place and check its entrance pin.</p>{onBackToGala && <button type="button" onClick={onBackToGala}><ArrowLeft size={14} />Back to this gala</button>}</div>}
      <form ref={plannerForm} id="journey-form" tabIndex={-1} onSubmit={(event) => { event.preventDefault(); void findRoutes() }}>
        <div className="cb-journey-fields"><div className="cb-field-stack"><PlaceField label="From" value={from} onChange={(place) => updatePlace('from', place)} onEdit={invalidate} onPick={() => setPicking('from')} /><PlaceField label="To" value={to} initialQuery={destination?.query} onChange={(place) => updatePlace('to', place)} onEdit={invalidate} onPick={() => setPicking('to')} /></div><button className="cb-swap cb-icon" type="button" aria-label="Swap starting point and destination" disabled={!from && !to} onClick={() => { invalidate(); setFrom(to); setTo(from); setPicking(null) }}><ArrowDownUp size={18} /></button></div>
        <div className="cb-location-actions"><button type="button" onClick={locate} disabled={locating}><LocateFixed size={15} />{locating ? 'Finding location…' : 'Use my location'}</button><button type="button" onClick={() => setPicking(!from ? 'from' : 'to')}><MapPin size={15} />Choose on map</button></div>
        {error && <p className="cb-error" role="alert">{error}</p>}{!hasGeoapifyKey && <p className="cb-error">Place search isn’t configured. You can still choose map pins.</p>}
      </form>
    </>}
    destinations={<section className="cb-place-picker" aria-label="Gala destinations"><button type="button" className="cb-place-picker-toggle" aria-expanded={showPlaces} onClick={() => setShowPlaces(!showPlaces)}><MapPin size={16} />Choose a gala spot{showPlaces ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>{showPlaces && <div className="cb-place-picker-content"><label htmlFor="gala-place-area">Area</label><select id="gala-place-area" value={placeArea} onChange={(event) => setPlaceArea(event.target.value)}>{destinationAreas.map((area) => <option key={area}>{area}</option>)}</select><div className="cb-place-choices">{galaPlaces.filter((place) => place.area === placeArea).map((place) => <button type="button" key={place.id} onClick={() => { updatePlace('to', place); setPicking(null); setShowPlaces(false) }}><span><strong>{place.name}</strong><small>{place.address}</small></span><ArrowRight size={15} /></button>)}</div><p>Fills your destination. Check its entrance pin.</p></div>}</section>}
    feedback={<section className="cb-feedback" aria-label="Beta feedback"><p>Notes stay on this device. Don’t include your home address or other private details.</p><label htmlFor="feedback-category">What needs checking?</label><select id="feedback-category" value={feedbackCategory} onChange={(event) => setFeedbackCategory(event.target.value)}>{['Boarding point', 'Signboard', 'Fare', 'Walking connection', 'Map or interface', 'Other'].map((category) => <option key={category}>{category}</option>)}</select><label htmlFor="feedback-note">Your note</label><textarea id="feedback-note" maxLength={2000} value={feedbackNote} onChange={(event) => setFeedbackNote(event.target.value)} placeholder="What did you notice? When did you travel?" /><button type="button" className="cb-secondary" disabled={!feedbackNote.trim()} onClick={saveFeedback}>Save note on this device</button>{feedback.length > 0 && <button type="button" className="cb-text-button" onClick={exportFeedback}><Download size={15} />Export {feedback.length} {feedback.length === 1 ? 'note' : 'notes'}</button>}<p role="status">{feedbackStatus}</p></section>}
  />

  return <div className={`cb-app${embedded ? ' cb-embedded' : ''}`} data-commute-theme={dark ? 'dark' : 'light'}>
    <a className="cb-skip" href="#journey-form" onClick={(event) => { event.preventDefault(); plannerForm.current?.focus(); plannerForm.current?.scrollIntoView({ block: 'nearest' }) }}>Skip to journey planner</a>
    {!embedded && <header className="cb-header">
      <a href="/" className="cb-brand" aria-label="Galaan home"><img src="/galaan-icon.svg" alt="" width="29" height="29" /><span>galaan</span></a>
      <span className="cb-divider" /><span className="cb-header-title"><Navigation size={17} />Commute</span><span className="cb-beta-tag">Private beta</span>
      <div className="cb-header-actions"><button type="button" className="cb-help" aria-label="About this beta" onClick={() => setShowHelp(!showHelp)} aria-expanded={showHelp}><CircleHelp size={18} /><span>About this beta</span></button><button type="button" className="cb-icon" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button></div>
    </header>}
    {embedded && <div className="cb-embedded-toolbar"><span>Commute beta · route coverage is still growing</span><button type="button" className="cb-help" onClick={() => setShowHelp(!showHelp)} aria-expanded={showHelp}><CircleHelp size={16} />About this beta</button></div>}
    {showHelp && <section className="cb-help-panel" aria-label="About the commute beta"><div><h2>A small start, with clear limits.</h2><p>Live place search and estimated walking directions work across Philippine locations. Transit includes LRT-1, LRT-2, MRT-3 and selected jeep, modern-jeep, UV, bus and e-trike connections. Selected Fairview, Novaliches and QC corridors connect to Cubao / Morayta; the reported Panorama–SM Masinag e-trike connects toward LRT-2 Antipolo. There is also an Ayala–BGC bus option. Inner Lagro streets and exact gate-side queues still need separate checks. Popular destination trips can combine rides with separate station or terminal walks. Dashed terracotta lines show estimated walking connections to mapped entrances or route-area references; long green dashes mark approximate ride corridors. These are partial plans: confirm loading points, route variants, availability and fares. Modern jeep does not confirm an electric vehicle. Other local routes remain incomplete.</p><p>Search text and requested walking coordinates go to Geoapify. Map views load from OpenFreeMap. Your searches aren’t saved by Galaan or shared with your circle. Feedback stays on this device until you export it.</p></div><button type="button" className="cb-icon" onClick={() => setShowHelp(false)} aria-label="Close beta information"><X size={18} /></button></section>}
    <main className={`cb-workspace ${sheetExpanded ? '' : 'cb-more-map'}`}>
      <aside className="cb-panel" aria-label="Journey planner">
        <button className="cb-sheet-toggle" type="button" onClick={() => setSheetExpanded(!sheetExpanded)} aria-expanded={sheetExpanded}>{sheetExpanded ? <ChevronDown size={16} /> : <ChevronUp size={16} />}{sheetExpanded ? 'More map' : 'Show journey planner'}</button>
        <div className="cb-panel-content">
          <div className="cb-panel-intro"><h1>Find your way.</h1><p>A commute for your next gala.</p></div>
          {destination && <div className="cb-gala-context"><strong>Opened from {destination.title}</strong><p>The gala’s place is filled in below. Choose its matching search result and check the entrance pin.</p>{onBackToGala && <button type="button" onClick={onBackToGala}><ArrowLeft size={14} />Back to this gala</button>}</div>}
          <form ref={plannerForm} id="journey-form" tabIndex={-1} onSubmit={(e) => { e.preventDefault(); void findRoutes() }}>
            <div className="cb-journey-fields"><div className="cb-field-stack">
              <PlaceField label="From" value={from} onChange={(place) => updatePlace('from', place)} onEdit={invalidate} onPick={() => setPicking('from')} />
              <PlaceField label="To" value={to} initialQuery={destination?.query} onChange={(place) => updatePlace('to', place)} onEdit={invalidate} onPick={() => setPicking('to')} />
            </div><button className="cb-swap cb-icon" type="button" aria-label="Swap starting point and destination" disabled={!from && !to} onClick={() => { invalidate(); setFrom(to); setTo(from); setPicking(null) }}><ArrowDownUp size={18} /></button></div>
            <div className="cb-location-actions"><button type="button" onClick={locate} disabled={locating}><LocateFixed size={15} />{locating ? 'Finding location…' : 'Use my location'}</button><button type="button" onClick={() => setPicking(picking ? null : !from ? 'from' : 'to')}><MapPin size={15} />{picking ? 'Cancel pin' : 'Choose on map'}</button></div>
            {picking && <div className="cb-pin-note" role="status">Tap the map for your {picking === 'from' ? 'starting point' : 'destination'}. <button type="button" onClick={() => setPicking(null)}>Cancel</button></div>}
            {error && <p className="cb-error" role="alert">{error}</p>}
            {!hasGeoapifyKey && <p className="cb-error">Geoapify isn’t configured. See COMMUTE-BETA.md for local setup.</p>}
            <button type="submit" className="cb-primary" disabled={busy}>{busy ? 'Finding routes…' : 'Find routes'}<ArrowRight size={18} /></button>
            <p className="cb-privacy">Your starting point stays out of your circle.</p>
          </form>
          <section className="cb-place-picker" aria-label="Gala destinations">
            <button type="button" className="cb-place-picker-toggle" aria-expanded={showPlaces} onClick={() => setShowPlaces(!showPlaces)}><MapPin size={16} />Choose a gala spot{showPlaces ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>
            {showPlaces && <div className="cb-place-picker-content"><label htmlFor="gala-place-area">Area</label><select id="gala-place-area" value={placeArea} onChange={(event) => setPlaceArea(event.target.value)}>{destinationAreas.map((area) => <option key={area}>{area}</option>)}</select><div className="cb-place-choices">{galaPlaces.filter((place) => place.area === placeArea).map((place) => <button type="button" key={place.id} onClick={() => { invalidate(); setTo(place); setPicking(null); setShowPlaces(false) }}><span><strong>{place.name}</strong><small>{place.address}</small></span><ArrowRight size={15} /></button>)}</div><p>Fills your destination. Check its entrance pin before travelling.</p></div>}
          </section>
          {searched && <section className="cb-results" aria-label="Route results" aria-busy={busy}>
            <div className="cb-results-heading"><h2 ref={resultsHeading} tabIndex={-1}>Your route options</h2><button type="button" className="cb-icon" aria-label="Refresh route options" disabled={busy} onClick={() => void findRoutes()}><RotateCcw size={16} /></button></div>
            <div className="cb-filters" role="group" aria-label="Filter route options">{(['all', 'transit', 'walk'] as const).map((value) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => { setFilter(value); const first = journeys.find((route) => value === 'all' || route.kind === value); setSelected(first?.id ?? ''); setShowDetails(false) }}>{value === 'all' ? 'All options' : value === 'transit' ? 'Transit' : 'Walking'}</button>)}</div>
            {!transitCount && filter !== 'walk' && <div className="cb-coverage-note"><strong>Transit coverage is incomplete here.</strong><p>A walking result does not mean there’s no jeep, UV or bus. This beta hasn’t matched one for these pins yet. Try a nearby supported area or Choose a gala spot; don’t assume walking is your only option.</p></div>}
            <div className="cb-route-options">{visible.map((journey) => <button type="button" className={`cb-route-option ${selected === journey.id ? 'cb-selected' : ''}`} key={journey.id} aria-pressed={selected === journey.id} onClick={() => { setSelected(journey.id); setShowDetails(false) }}><span className="cb-option-top"><strong>{journey.title}</strong>{selected === journey.id && <Check size={18} />}</span><span className="cb-option-subtitle">{journey.kind === 'walk' ? <Footprints size={14} /> : journey.vehicle === 'rail' ? <TrainFront size={14} /> : <BusFront size={14} />}{journey.subtitle}</span>{journey.kind === 'walk' && <span className="cb-walk-meta">{journey.duration ? `About ${Math.ceil(journey.duration / 60)} min` : 'Time unavailable'}{journey.distance ? ` · ${formatDistance(journey.distance)}` : ''}</span>}<span className="cb-path-status">{mapPathState(journey).label}</span><span className={`cb-evidence-status ${journey.complete ? '' : 'cb-partial'}`}>{journey.status}</span></button>)}</div>
            {busy && <div className="cb-route-skeleton" role="status"><span /><span />Finding an estimated walking path…</div>}
            {walkError && <p className={walkingLimitNote ? 'cb-coverage-note' : 'cb-error'} role={walkingLimitNote ? 'status' : 'alert'}>{walkError}</p>}
            {chosen && visible.some((journey) => journey.id === chosen.id) && <div className="cb-journey-summary"><p className="cb-fare">{chosen.fare}</p>{connectionsBusy && <p className="cb-total-note" role="status">Finding walking connections…</p>}{chosen.walking && <p className="cb-total-note" role="status">{chosen.walking.mapped ? `${chosen.walking.mapped} of ${chosen.walking.total} walking connections mapped · terracotta dashes` : 'Walking connections not mapped for this option yet.'}{chosen.walking.mapped < chosen.walking.total ? ' · check the remaining approach locally' : ''}</p>}{!chosen.complete && <p className="cb-total-note">Partial transit plan · total time and fare unavailable.</p>}<button type="button" className="cb-secondary cb-details-toggle" onClick={() => setShowDetails(!showDetails)} aria-expanded={showDetails}>{showDetails ? 'Hide journey details' : 'See journey details'}{showDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>
              {showDetails && <div className="cb-details"><ol className="cb-step-list">{chosen.steps.map((step, index) => <li key={`${chosen.id}-${index}`}><span className="cb-step-icon">{stepIcon(step.kind)}</span><div><h3>{step.title}</h3><p>{step.description}</p>{step.caution && <p className="cb-caution">{step.caution}</p>}</div></li>)}</ol></div>}
            </div>}
          </section>}
          <footer className="cb-panel-footer"><button type="button" onClick={() => { setShowFeedback(!showFeedback); setFeedbackStatus('') }} aria-expanded={showFeedback}><MessageSquare size={15} />Something to correct?</button><a href="https://www.geoapify.com/" target="_blank" rel="noreferrer">Powered by Geoapify</a></footer>
          {showFeedback && <section className="cb-feedback" aria-label="Beta feedback"><h2>Help check the route.</h2><p>Notes stay on this device. Don’t include your home address or other private details.</p><label htmlFor="feedback-category">What needs checking?</label><select id="feedback-category" value={feedbackCategory} onChange={(e) => setFeedbackCategory(e.target.value)}>{['Boarding point', 'Signboard', 'Fare', 'Walking connection', 'Map or interface', 'Other'].map((category) => <option key={category}>{category}</option>)}</select><label htmlFor="feedback-note">Your note</label><textarea id="feedback-note" maxLength={2000} value={feedbackNote} onChange={(e) => setFeedbackNote(e.target.value)} placeholder="What did you notice? When did you travel?" /><button type="button" className="cb-secondary" disabled={!feedbackNote.trim()} onClick={saveFeedback}>Save note on this device</button>{feedback.length > 0 && <button type="button" className="cb-text-button" onClick={exportFeedback}><Download size={15} />Export {feedback.length} {feedback.length === 1 ? 'note' : 'notes'}</button>}<p role="status">{feedbackStatus}</p></section>}
          <a className="cb-back" href={embedded ? '#home' : '/'} onClick={onHome ? (event) => { event.preventDefault(); onHome() } : undefined}><ArrowLeft size={14} />{embedded ? 'Back to calendar' : 'Back to Galaan'}</a>
        </div>
      </aside>
      <CommuteMap from={from} to={to} journey={mapJourney} picking={picking} onPick={pin} dark={dark} />
    </main>
  </div>
}

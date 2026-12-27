import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, BusFront, Check, ChevronDown, ChevronUp, CircleHelp, Footprints, Info, Map, MapPin, MessageSquare, Moon, RotateCcw, SlidersHorizontal, Sun, TrainFront, X } from 'lucide-react'
import { CommuteMap } from './CommuteMap'
import { mapPathState } from './mapPresentation'
import { journeyRideCount, journeyStepFocus } from './mobileJourney'
import type { Coordinate, Endpoint, Journey, JourneyStep, Place } from './types'
import './mobile-commute.css'

export type MobileCommutePhase = 'places' | 'options' | 'map' | 'details'
type Props = {
  phase: MobileCommutePhase; onPhase: (phase: MobileCommutePhase) => void
  from: Place | null; to: Place | null; picking: Endpoint | null; onPick: (target: Endpoint, coordinate: Coordinate) => void; onCancelPin: () => void
  planner: ReactNode; destinations: ReactNode; feedback: ReactNode
  journeys: Journey[]; chosen: Journey | null; busy: boolean; connectionsBusy: boolean
  filter: 'all' | 'transit' | 'walk'; onFilter: (filter: 'all' | 'transit' | 'walk') => void; onSelect: (id: string) => void; onRefresh: () => void
  error: string; walkError: string; walkingLimitNote: boolean
  dark: boolean; onTheme?: () => void; onHome?: () => void
}

function transportIcon(kind: JourneyStep['kind']) {
  return kind === 'rail' ? <TrainFront size={17} /> : kind === 'arrival' ? <MapPin size={17} /> : kind === 'walk' ? <Footprints size={17} /> : <BusFront size={17} />
}
function transportName(kind: JourneyStep['kind']) {
  return { rail: 'Train', jeep: 'Jeep', 'modern-jeep': 'Modern jeep', uv: 'UV', bus: 'Bus', 'e-trike': 'E-trike', walk: 'Walk', arrival: 'Arrive' }[kind]
}
function routeMeta(journey: Journey) {
  if (journey.kind === 'walk') return [journey.duration ? `About ${Math.ceil(journey.duration / 60)} min` : 'On foot', journey.distance ? `${(journey.distance / 1000).toFixed(1)} km` : 'No rides'].join(' · ')
  const count = journeyRideCount(journey)
  return `${count} ${count === 1 ? 'ride' : 'rides'}${count > 1 ? ` · ${count - 1} ${count === 2 ? 'transfer' : 'transfers'}` : ''}`
}

export function MobileCommuteView(props: Props) {
  const { phase, onPhase, from, to, chosen, picking, dark } = props
  const [auxiliary, setAuxiliary] = useState<'about' | 'feedback' | null>(null)
  const [focused, setFocused] = useState<{ journey: string; step: number } | null>(null)
  const [expandedFor, setExpandedFor] = useState<'places' | 'options' | null>(null)
  const [placeMapExpanded, setPlaceMapExpanded] = useState(false)
  const panelId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const focus = phase === 'map' && chosen && focused?.journey === chosen.id ? journeyStepFocus(chosen, focused.step, from, to) : null
  const options = props.journeys.filter((route) => props.filter === 'all' || route.kind === props.filter)
  const transitCount = props.journeys.filter((route) => route.kind === 'transit').length
  const trip = from && to ? `${from.name} → ${to.name}` : 'Choose two places'
  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [phase, auxiliary])

  function home() { if (props.onHome) props.onHome(); else window.location.assign('/') }
  function back() {
    if (auxiliary) { setAuxiliary(null); return }
    if (picking) { props.onCancelPin(); return }
    if (phase === 'details') onPhase('map')
    else if (phase === 'map') { setFocused(null); onPhase('options') }
    else if (phase === 'options') onPhase('places')
    else home()
  }
  function viewStep(index: number) {
    if (!chosen) return
    setFocused({ journey: chosen.id, step: index }); onPhase('map')
  }
  const subtitle = auxiliary ? (auxiliary === 'about' ? 'About this beta' : 'Help check a route') : picking ? 'Choose a map pin' : phase === 'places' ? 'For your next gala' : phase === 'options' ? 'Choose your way' : phase === 'details' ? 'One step at a time' : 'Your selected route'
  const expanded = !picking && !auxiliary && expandedFor === phase
  function resizeControl(panel: 'places' | 'options') {
    const isExpanded = expandedFor === panel
    return <div className="cm-sheet-tools"><button type="button" className="cm-sheet-toggle" aria-expanded={isExpanded} aria-controls={`${panelId}-${panel}`} onClick={() => setExpandedFor(isExpanded ? null : panel)}>{isExpanded ? <ChevronDown size={17} /> : <ChevronUp size={17} />}{isExpanded ? 'More map' : panel === 'places' ? 'Expand planner' : 'More routes'}</button></div>
  }

  return <div className="cb-app cb-mobile-flow" data-commute-theme={dark ? 'dark' : 'light'}>
    <header className="cm-header"><button type="button" className="cm-header-back" onClick={back} aria-label={auxiliary ? 'Close information' : phase === 'places' && !picking ? 'Back to calendar' : 'Go back'}>{auxiliary ? <X size={19} /> : <ArrowLeft size={20} />}<span>{auxiliary ? 'Close' : phase === 'places' && !picking ? 'Calendar' : 'Back'}</span></button><div><strong>Commute</strong><span>{subtitle}</span></div>{!auxiliary && <button type="button" className="cm-icon cm-help" onClick={() => setAuxiliary('about')} aria-label="About Commute"><CircleHelp size={19} /></button>}<img className={`cm-brand${auxiliary ? ' cm-brand-alone' : ''}`} src="/galaan-icon.svg" width="27" height="27" alt="Galaan" /></header>
    <main className={`cm-workspace cm-${phase}${picking ? ' cm-picking' : ''}${auxiliary ? ' cm-aux-open' : ''}${expanded ? ' cm-expanded' : ''}${placeMapExpanded ? ' cm-place-map-expanded' : ''}`} aria-label="Commute planner">
      <CommuteMap from={from} to={to} journey={phase === 'places' ? null : chosen} picking={picking} onPick={props.onPick} dark={dark} compact focus={focus} concealed={phase === 'details' || Boolean(auxiliary)} />
      <section className="cm-sheet cm-places-sheet" hidden={phase !== 'places'} aria-label="Choose places" inert={Boolean(auxiliary)}>
        {picking ? <div className="cm-pin-prompt"><strong>Tap the map for your {picking === 'from' ? 'starting point' : 'destination'}.</strong><p>You can drag the pin to adjust it.</p>{props.error && <p className="cb-error" role="alert">{props.error}</p>}<button type="button" className="cb-secondary" onClick={props.onCancelPin}>Back to places</button></div> : <>
          <div className="cm-sheet-scroll" id={`${panelId}-places`}><div className="cm-planner-heading"><h1 ref={phase === 'places' && !auxiliary ? heading : undefined} tabIndex={-1}>Plan a commute</h1><button type="button" className="cm-map-toggle" aria-expanded={placeMapExpanded} aria-label={placeMapExpanded ? 'Show smaller map preview' : 'Show larger map preview'} onClick={() => setPlaceMapExpanded(!placeMapExpanded)}><Map size={16} /><span>{placeMapExpanded ? 'Less map' : 'More map'}</span></button></div>{props.planner}{props.destinations}</div>
          <footer className="cm-footer"><button type="submit" form="journey-form" className="cb-primary" disabled={props.busy || !from || !to}>{props.busy ? 'Finding routes…' : 'Find routes'}<ArrowRight size={18} /></button><p className="cm-privacy">Your starting point stays private.</p></footer>
        </>}
      </section>
      {phase === 'options' && <section className="cm-sheet cm-options-sheet" aria-label="Route options" inert={Boolean(auxiliary)}>
        {resizeControl('options')}<div className="cm-sheet-heading"><div><h1 ref={!auxiliary ? heading : undefined} tabIndex={-1}>Choose your route.</h1><p>{trip}</p></div><button type="button" className="cm-icon" onClick={() => onPhase('places')} aria-label="Edit places"><SlidersHorizontal size={19} /></button></div>
        <div className="cm-option-scroll" id={`${panelId}-options`} aria-busy={props.busy}>
          <div className="cb-filters" role="group" aria-label="Filter route options">{(['all', 'transit', 'walk'] as const).map((filter) => <button type="button" key={filter} aria-pressed={filter === props.filter} onClick={() => { setFocused(null); props.onFilter(filter) }}>{filter === 'all' ? 'All options' : filter === 'transit' ? 'Transit' : 'Walking'}</button>)}</div>
          {!transitCount && !props.busy && props.filter !== 'walk' && <p className="cm-coverage" role="status">No transit match for these pins yet. This doesn’t mean walking is your only option.</p>}
          <div className="cm-route-options">{options.map((route) => {
            const item = chosen?.id === route.id ? chosen : route
            const modes = item.kind === 'walk' ? ['walk' as const] : item.steps.filter((step, index, list) => step.kind !== 'arrival' && (index === 0 || step.kind !== list[index - 1].kind)).map((step) => step.kind)
            return <button type="button" key={item.id} className={`cm-route-option${chosen?.id === item.id ? ' cm-selected' : ''}`} aria-pressed={chosen?.id === item.id} onClick={() => { setFocused(null); props.onSelect(item.id) }}><span className="cm-option-title"><strong>{item.title}</strong>{chosen?.id === item.id && <Check size={18} />}</span><span className="cm-mode-sequence">{modes.map((mode, index) => <span key={`${mode}-${index}`}>{index > 0 && <ArrowRight size={11} aria-hidden="true" />}<span className="cm-mode-chip"><span aria-hidden="true">{transportIcon(mode)}</span>{transportName(mode)}</span></span>)}</span><span className="cm-route-meta">{routeMeta(item)}</span><small>{mapPathState(item).label}</small>{item.kind === 'transit' && <small>{item.status}</small>}</button>
          })}</div>
          {props.busy && <p className="cm-loading" role="status">Finding an estimated walking option…</p>}
          {props.walkError && <p className={props.walkingLimitNote ? 'cm-coverage' : 'cb-error'} role={props.walkingLimitNote ? 'status' : 'alert'}>{props.walkError}</p>}
          {!options.length && !props.busy && <p className="cm-empty">No options in this filter. Try another filter or edit your places.</p>}
        </div><footer className="cm-footer cm-option-footer"><button type="button" className="cm-icon" aria-label="Refresh routes" disabled={props.busy} onClick={props.onRefresh}><RotateCcw size={18} /></button><button type="button" className="cb-primary" disabled={!chosen || !options.some((item) => item.id === chosen.id)} onClick={() => onPhase('map')}>View route<ArrowUpRight size={18} /></button></footer>
      </section>}
      {phase === 'map' && chosen && <section className="cm-sheet cm-selected-sheet" aria-label="Selected route" inert={Boolean(auxiliary)}><div className="cm-selected-scroll"><div className="cm-sheet-heading"><div><h1 ref={!auxiliary ? heading : undefined} tabIndex={-1}>{chosen.title}</h1><p>{routeMeta(chosen)}</p></div><span className="cm-transport">{transportIcon(chosen.kind === 'walk' ? 'walk' : chosen.vehicle ?? 'bus')}</span></div>
        <div className="cm-map-summary" role="status">{focus ? <><strong>{focus.label}</strong><span>{focus.areaOnly ? 'Reference area · exact access needs checking' : 'Mapped segment highlighted'}</span><button type="button" className="cb-text-button" onClick={() => setFocused(null)}>Show whole route</button></> : <><span>{mapPathState(chosen).label}</span>{props.connectionsBusy && <span>Finding walking connections…</span>}</>}</div>
        </div><div className="cm-selected-actions"><button type="button" className="cb-secondary" onClick={() => { setFocused(null); onPhase('options') }}>Other routes</button><button type="button" className="cb-primary" onClick={() => onPhase('details')}>Route details<ArrowRight size={17} /></button></div>
      </section>}
      {phase === 'details' && chosen && <section className="cm-directions" aria-label="Route directions" inert={Boolean(auxiliary)}><div className="cm-directions-scroll"><div className="cm-directions-heading"><span className="cm-eyebrow">YOUR JOURNEY</span><h1 ref={!auxiliary ? heading : undefined} tabIndex={-1}>{chosen.title}</h1><p>{trip}</p><button type="button" className="cb-secondary" onClick={() => onPhase('map')}><Map size={16} />Show map</button></div>
        <div className="cm-fare"><strong>{chosen.fare}</strong>{!chosen.complete && <p>Partial transit plan · total time and fare unavailable.</p>}<p>{mapPathState(chosen).label}</p>{chosen.kind === 'transit' && <p>{chosen.status}</p>}{props.connectionsBusy && <p role="status">Finding walking connections…</p>}{chosen.walking && <p>{chosen.walking.mapped} of {chosen.walking.total} walking connections mapped.</p>}</div>
          <ol className="cm-timeline">{chosen.steps.map((step, index) => {
            const signboard = step.kind !== 'walk' && step.kind !== 'arrival' ? step.title.match(/[“"]([^”"]+)[”"]/)?.[1] : null
            // Eligibility, required documents and access restrictions stay open.
            const importantNote = Boolean(step.caution && /\b(eligib\w*|resident\w*|student\w*|ID|identification|require\w*|restrict\w*|passengers? only)\b/i.test(step.caution))
            return <li key={`${chosen.id}-${index}`}><span className="cm-step-icon">{transportIcon(step.kind)}</span><div><h2>{signboard ? `Board the ${transportName(step.kind).toLowerCase()}` : step.title}</h2>{signboard && <div className="cm-signboard"><span>Look for this signboard</span><strong>{signboard}</strong></div>}<p>{step.description}</p>{step.caution && <details className="cm-step-notes" open={importantNote || undefined}><summary>Route notes and limitations</summary><p>{step.caution}</p></details>}{journeyStepFocus(chosen, index, from, to) && <button type="button" className="cm-step-map" onClick={() => viewStep(index)}>Show on map<ArrowUpRight size={14} /></button>}</div></li>
          })}</ol>
          <div className="cm-check"><Info size={18} /><div><strong>Before you travel</strong><p>{chosen.kind === 'transit' ? 'Confirm loading points, signboards, availability and fares. Live arrivals aren’t available.' : 'Check crossings, public access and the destination entrance. Mapped paths may miss closures.'}</p></div></div><button type="button" className="cb-text-button cm-report" onClick={() => setAuxiliary('feedback')}><MessageSquare size={16} />Something to correct?</button></div>
        <footer className="cm-footer"><button type="button" className="cb-primary" onClick={() => onPhase('map')}>Back to route map<Map size={17} /></button></footer>
      </section>}
      {auxiliary && <section className="cm-auxiliary" aria-label={auxiliary === 'about' ? 'About Commute' : 'Route feedback'}><div className="cm-directions-heading"><h1 ref={heading} tabIndex={-1}>{auxiliary === 'about' ? 'About Commute' : 'Help check the route.'}</h1></div><div className="cm-directions-scroll">{auxiliary === 'feedback' ? props.feedback : <div className="cm-about"><p>Commute is a beta. Transit includes selected rail, jeep, modern-jeep, UV, bus and e-trike connections. Coverage is incomplete, so a walking result doesn’t mean there are no rides.</p><p>Solid green shows mapped rides, long green dashes mark approximate corridors, and terracotta dashes show estimated walks. Missing sections stay undrawn. Confirm loading points and fares before travelling.</p><p>Search text and requested walking coordinates go to Geoapify. Maps load from OpenFreeMap. Searches aren’t saved by Galaan or shared with your circle. Feedback stays on this device until you export it.</p><button type="button" className="cb-secondary" onClick={() => setAuxiliary('feedback')}><MessageSquare size={16} />Report a route issue</button>{props.onTheme && <button type="button" className="cb-secondary" onClick={props.onTheme}>{dark ? <Sun size={16} /> : <Moon size={16} />}{dark ? 'Use light mode' : 'Use dark mode'}</button>}<a href="https://www.geoapify.com/" target="_blank" rel="noreferrer">Powered by Geoapify</a><button type="button" className="cb-text-button" onClick={home}><ArrowLeft size={16} />Back to calendar</button></div>}</div></section>}
    </main>
  </div>
}

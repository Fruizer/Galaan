import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { ArrowLeft, ArrowRight, BusFront, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CircleHelp, Footprints, MapPin, MessageSquare, Moon, Navigation, RotateCcw, Sun, X } from 'lucide-react'
import { CommuteMap } from './CommuteMap'
import { journeyRideCount, journeyStepFocus } from './mobileJourney'
import { mapPathState } from './mapPresentation'
import type { MapInsets } from './mapViewport'
import type { Coordinate, Endpoint, Journey, Place } from './types'
import './desktop-commute.css'

type Props = {
  embedded: boolean; dark: boolean; onTheme: () => void; onHome?: () => void
  from: Place | null; to: Place | null; picking: Endpoint | null
  onPick: (target: Endpoint, coordinate: Coordinate) => void; onCancelPin: () => void
  planner: ReactNode; destinations: ReactNode; feedback: ReactNode; help: ReactNode
  journeys: Journey[]; chosen: Journey | null; searched: boolean; busy: boolean; connectionsBusy: boolean
  filter: 'all' | 'transit' | 'walk'; onFilter: (filter: 'all' | 'transit' | 'walk') => void
  onSelect: (id: string) => void; onRefresh: () => void
  walkError: string; walkingLimitNote: boolean; resultsHeading: RefObject<HTMLHeadingElement | null>
}

function routeMeta(journey: Journey) {
  if (journey.kind === 'walk') return `${journey.duration ? `About ${Math.ceil(journey.duration / 60)} min` : 'On foot'}${journey.distance ? ` · ${(journey.distance / 1000).toFixed(1)} km` : ''}`
  const count = journeyRideCount(journey)
  return `${count} ${count === 1 ? 'ride' : 'rides'}${count > 1 ? ` · ${count - 1} ${count === 2 ? 'transfer' : 'transfers'}` : ''}`
}

function AuxiliaryDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = ref.current
    dialog?.showModal()
    return () => { dialog?.close(); previous?.focus({ preventScroll: true }) }
  }, [])
  return <dialog ref={ref} className="dcc-dialog" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === ref.current) { const box = ref.current.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) onClose() } }}>
    <header><h2 id={titleId}>{title}</h2><button type="button" className="cb-icon" aria-label={`Close ${title.toLowerCase()}`} onClick={onClose}><X size={18} /></button></header>
    <div className="dcc-dialog-body">{children}</div>
  </dialog>
}

export function DesktopCommuteView(props: Props) {
  const { from, to, chosen, picking, searched, busy, filter, resultsHeading } = props
  const [auxiliary, setAuxiliary] = useState<'places' | 'feedback' | 'about' | null>(null)
  const [inspected, setInspected] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<number | null>(0)
  const [focused, setFocused] = useState<{ key: string; index: number } | null>(null)
  const [optionsHidden, setOptionsHidden] = useState(false)
  const [insets, setInsets] = useState<MapInsets>({ top: 180, right: 64, bottom: 64, left: 32 })
  const canvas = useRef<HTMLElement>(null)
  const search = useRef<HTMLElement>(null)
  const dock = useRef<HTMLElement>(null)
  const inspector = useRef<HTMLElement>(null)
  const focusNote = useRef<HTMLDivElement>(null)
  const directionsHeading = useRef<HTMLHeadingElement>(null)
  const directionsButton = useRef<HTMLButtonElement>(null)
  const cards = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const tripKey = `${from?.coordinate.join(',')}|${to?.coordinate.join(',')}`
  const selectionKey = chosen ? `${tripKey}|${chosen.id}` : ''
  const directions = Boolean(chosen && inspected === selectionKey && searched && !picking)
  const focus = useMemo(() => directions && chosen && focused?.key === selectionKey ? journeyStepFocus(chosen, focused.index, from, to) : null, [directions, chosen, focused, selectionKey, from, to])
  const visible = props.journeys.filter((route) => filter === 'all' || route.kind === filter)
  const noTransit = !props.journeys.some((route) => route.kind === 'transit')
  const showDock = searched && !directions && !optionsHidden && !picking
  const hasFocus = Boolean(focus)

  // Actual overlay dimensions determine the remaining map viewport, including at zoom.
  useEffect(() => {
    const surface = canvas.current
    if (!surface) return
    function measure() {
      const rect = surface!.getBoundingClientRect()
      const top = search.current?.getBoundingClientRect()
      const bottom = dock.current?.getBoundingClientRect()
      const side = inspector.current?.getBoundingClientRect()
      const note = focusNote.current?.getBoundingClientRect()
      const next = {
        top: top ? top.bottom - rect.top + 20 : 70,
        right: side ? rect.right - side.left + 24 : 64,
        bottom: Math.max(bottom ? rect.bottom - bottom.top + 24 : 70, note ? rect.bottom - note.top + 24 : 0),
        left: 32,
      }
      setInsets((current) => Object.keys(next).every((key) => Math.abs(next[key as keyof MapInsets] - current[key as keyof MapInsets]) < 1) ? current : next)
      surface!.style.setProperty('--dcc-search-bottom', `${top ? top.bottom - rect.top : 20}px`)
    }
    const observer = new ResizeObserver(measure)
    for (const node of [surface, search.current, dock.current, inspector.current, focusNote.current]) if (node) observer.observe(node)
    measure()
    return () => observer.disconnect()
  }, [directions, showDock, picking, hasFocus])

  useEffect(() => {
    if (directions) directionsHeading.current?.focus({ preventScroll: true })
  }, [directions])

  function closeDirections() {
    setInspected(null); setFocused(null); setOptionsHidden(false)
    requestAnimationFrame(() => directionsButton.current?.focus({ preventScroll: true }))
  }
  function startSearch() { setInspected(null); setFocused(null); setOptionsHidden(false) }
  function selectRoute(id: string) { setFocused(null); setInspected(null); setExpanded(0); props.onSelect(id) }
  function home() { if (props.onHome) props.onHome(); else window.location.assign('/') }

  return <div className={`cb-app cb-desktop-canvas${props.embedded ? ' cb-embedded' : ''}`} data-commute-theme={props.dark ? 'dark' : 'light'}>
    <a className="cb-skip" href="#journey-form" onClick={(event) => { event.preventDefault(); search.current?.querySelector<HTMLInputElement>('input')?.focus() }}>Skip to journey planner</a>
    {!props.embedded && <header className="cb-header"><a href="/" className="cb-brand"><img src="/galaan-icon.svg" width="29" height="29" alt="" />galaan</a><span className="cb-header-title"><Navigation size={17} />Commute</span><span className="cb-beta-tag">Private beta</span><div className="cb-header-actions"><button type="button" className="cb-text-button" onClick={home}><ArrowLeft size={16} />Calendar</button><button type="button" className="cb-icon" onClick={props.onTheme} aria-label={props.dark ? 'Switch to light mode' : 'Switch to dark mode'}>{props.dark ? <Sun size={18} /> : <Moon size={18} />}</button></div></header>}
    <div className="dcc-statusbar"><span>Commute beta · route coverage is still growing</span><div><button type="button" onClick={() => setAuxiliary('feedback')}><MessageSquare size={14} />Something to correct?</button><button type="button" onClick={() => setAuxiliary('about')}><CircleHelp size={14} />About this beta</button></div></div>
    <main ref={canvas} className={`dcc-canvas${directions ? ' dcc-with-directions' : ''}${picking ? ' dcc-picking' : ''}`} aria-label="Journey planner and map" onKeyDown={(event) => { if (event.key === 'Escape' && !auxiliary) { if (picking) { props.onCancelPin(); event.stopPropagation() } else if (directions) { closeDirections(); event.stopPropagation() } } }}>
      <CommuteMap from={from} to={to} journey={chosen} picking={picking} onPick={props.onPick} dark={props.dark} compact focus={focus} viewportInsets={insets} onFit={() => setFocused(null)} />
      <section ref={search} className="dcc-search dcc-surface" aria-label="Your trip" onSubmitCapture={startSearch}>
        <div className="dcc-search-heading"><h1>Find your way.</h1><button type="button" className="cb-text-button" onClick={() => setAuxiliary('places')}><MapPin size={14} />Choose a gala spot</button></div>
        {props.planner}
      </section>
      {picking && <div className="dcc-pin-prompt dcc-surface" role="status"><div><strong>Choose your {picking === 'from' ? 'starting point' : 'destination'}</strong><p>Click the map to place a pin. Drag it to adjust.</p></div><button type="button" className="cb-secondary" onClick={props.onCancelPin}>Cancel pin</button></div>}
      {showDock && <section ref={dock} id={panelId} className="dcc-dock dcc-surface" aria-label="Route options" aria-busy={busy}>
        <header className="dcc-dock-heading"><div><h2 ref={resultsHeading} tabIndex={-1}>Ways to get there</h2><span>{visible.length} {visible.length === 1 ? 'option' : 'options'}{busy ? ' · checking walking paths…' : ''}</span></div><div className="dcc-dock-tools"><div className="cb-filters" role="group" aria-label="Filter route options">{(['all', 'transit', 'walk'] as const).map((value) => <button type="button" key={value} aria-pressed={value === filter} onClick={() => { props.onFilter(value); setFocused(null) }}>{value === 'all' ? 'All options' : value === 'transit' ? 'Transit' : 'Walking'}</button>)}</div><button type="button" className="cb-icon" aria-label="Refresh route options" disabled={busy} onClick={() => { startSearch(); props.onRefresh() }}><RotateCcw size={16} /></button><button type="button" className="cb-text-button" aria-controls={panelId} aria-expanded onClick={() => setOptionsHidden(true)}><ChevronDown size={16} />Hide options</button></div></header>
        {noTransit && filter !== 'walk' && <p className="dcc-coverage" role="status">Transit coverage is incomplete here. A walking result doesn’t mean there’s no jeep, UV or bus for these places.</p>}
        <div className="dcc-cards-wrap"><button type="button" className="cb-icon dcc-card-arrow" aria-label="Previous route options" disabled={visible.length < 2} onClick={() => cards.current?.scrollBy({ left: -(cards.current.clientWidth * .8), behavior: 'auto' })}><ChevronLeft size={18} /></button><div ref={cards} className="dcc-cards" aria-label="Compare routes" tabIndex={0}>
          {visible.map((route) => <button type="button" key={route.id} className="dcc-route" aria-pressed={route.id === chosen?.id} onClick={() => selectRoute(route.id)}><span className="dcc-route-top"><strong>{route.title}</strong>{route.id === chosen?.id ? <Check size={17} /> : route.kind === 'walk' ? <Footprints size={17} /> : <BusFront size={17} />}</span><span>{routeMeta(route)}</span><small>{route.subtitle}</small><small>{mapPathState(route).label}</small><small className="dcc-route-status">{route.status}</small></button>)}
          {!visible.length && <p className="dcc-no-results">{busy ? 'Checking routes…' : filter === 'all' ? 'No route matched these places yet. Try a nearby public landmark or adjust your pins.' : `No ${filter === 'walk' ? 'walking' : 'transit'} option for these places yet. Try All options.`}</p>}
        </div><button type="button" className="cb-icon dcc-card-arrow" aria-label="More route options" disabled={visible.length < 2} onClick={() => cards.current?.scrollBy({ left: cards.current.clientWidth * .8, behavior: 'auto' })}><ChevronRight size={18} /></button></div>
        {props.walkError && <p className={props.walkingLimitNote ? 'dcc-coverage' : 'cb-error'} role={props.walkingLimitNote ? 'status' : 'alert'}>{props.walkError}</p>}
        {chosen && <footer className="dcc-dock-footer"><div><strong>{chosen.fare}</strong><p>{props.connectionsBusy ? 'Finding walking connections…' : !chosen.complete ? 'Partial transit plan · total time and fare unavailable.' : chosen.geometryLabel}</p></div><button ref={directionsButton} type="button" className="cb-primary" onClick={() => { setInspected(selectionKey); setExpanded(0); setFocused(null) }}>View directions<ArrowRight size={17} /></button></footer>}
      </section>}
      {searched && !directions && optionsHidden && !picking && <button type="button" className="dcc-show-options cb-secondary" aria-controls={panelId} aria-expanded={false} onClick={() => { setOptionsHidden(false); requestAnimationFrame(() => resultsHeading.current?.focus()) }}><ChevronUp size={17} />Show route options</button>}
      {directions && chosen && <aside ref={inspector} className="dcc-inspector dcc-surface" aria-labelledby="dcc-directions-heading"><header><button type="button" className="cb-text-button" onClick={closeDirections}><ArrowLeft size={16} />Back to route options</button><button type="button" className="cb-icon" aria-label="Close directions" onClick={closeDirections}><X size={17} /></button></header><div className="dcc-inspector-content"><h2 id="dcc-directions-heading" ref={directionsHeading} tabIndex={-1}>{chosen.title}</h2><p className="dcc-trip">{from?.name} → {to?.name}</p><div className="dcc-summary"><strong>{chosen.fare}</strong><p>{routeMeta(chosen)} · {mapPathState(chosen).label}</p><p>{chosen.status}</p>{!chosen.complete && <p>Partial transit plan · total time and fare unavailable.</p>}{props.connectionsBusy && <p role="status">Finding walking connections…</p>}{chosen.walking && <p>{chosen.walking.mapped} of {chosen.walking.total} walking connections mapped{chosen.walking.mapped < chosen.walking.total ? ' · check the remaining approach locally' : ''}.</p>}</div>
        <ol className="dcc-steps">{chosen.steps.map((step, index) => {
          const open = expanded === index
          const stepFocus = journeyStepFocus(chosen, index, from, to)
          const restriction = step.caution && /\b(eligib\w*|resident\w*|student\w*|ID|identification|require\w*|restrict\w*|passengers? only)\b/i.test(step.caution)
          return <li key={`${chosen.id}-${index}`}><button type="button" className="dcc-step-heading" aria-expanded={open} aria-controls={open ? `${panelId}-step-${index}` : undefined} onClick={() => setExpanded(open ? null : index)}><span className="dcc-step-number">{index + 1}</span><strong>{step.title}</strong>{open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>{restriction && <p className="dcc-caution">{step.caution}</p>}{open && <div className="dcc-step-content" id={`${panelId}-step-${index}`}><p>{step.description}</p>{step.caution && !restriction && <p className="dcc-caution">{step.caution}</p>}{stepFocus ? <button type="button" className="cb-text-button" aria-pressed={focused?.key === selectionKey && focused.index === index} onClick={() => setFocused({ key: selectionKey, index })}><MapPin size={15} />{stepFocus.areaOnly ? 'Show reference area' : 'Show on map'}</button> : <p className="dcc-unmapped">This step’s path isn’t mapped yet.</p>}</div>}</li>
        })}</ol><button type="button" className="cb-text-button" onClick={() => setAuxiliary('feedback')}><MessageSquare size={15} />Something to correct?</button></div></aside>}
      {focus && <div ref={focusNote} className="dcc-focus-note dcc-surface" role="status"><strong>{focus.label}</strong><p>{focus.areaOnly ? 'Reference area · exact path or boarding curb needs checking.' : 'Highlighted step on the map.'}</p><button type="button" className="cb-text-button" onClick={() => setFocused(null)}>Show whole route</button></div>}
    </main>
    {auxiliary && <AuxiliaryDialog title={auxiliary === 'places' ? 'Choose a gala spot' : auxiliary === 'feedback' ? 'Help check the route' : 'About the commute beta'} onClose={() => setAuxiliary(null)}>{auxiliary === 'places' ? <div onClick={(event) => { if ((event.target as HTMLElement).closest('.cb-place-choices button')) setAuxiliary(null) }}>{props.destinations}</div> : auxiliary === 'feedback' ? props.feedback : props.help}</AuxiliaryDialog>}
  </div>
}

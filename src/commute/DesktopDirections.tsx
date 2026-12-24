import type { RefObject } from 'react'
import { BusFront, ChevronDown, ChevronUp, Footprints, MapPin, TrainFront } from 'lucide-react'
import { journeyStepFocus } from './mobileJourney'
import { mapPathState } from './mapPresentation'
import type { Journey, JourneyStep, Place } from './types'

type Props = {
  journey: Journey; from: Place | null; to: Place | null
  expanded: number | null; onExpand: (index: number | null) => void
  focusedIndex: number | null; onShowStep: (index: number) => void
  connectionsBusy: boolean; headingRef: RefObject<HTMLHeadingElement | null>; id: string
}

function modeIcon(kind: JourneyStep['kind']) {
  return kind === 'rail' ? <TrainFront size={15} /> : kind === 'walk' ? <Footprints size={15} /> : kind === 'arrival' ? <MapPin size={15} /> : <BusFront size={15} />
}

export function DesktopDirections({ journey, from, to, expanded, onExpand, focusedIndex, onShowStep, connectionsBusy, headingRef, id }: Props) {
  const walking = journey.kind === 'walk'
  return <>
    <div className="dcc-directions-intro">
      <span className="dcc-directions-label">Directions</span>
      <h2 id={`${id}-heading`} ref={headingRef} tabIndex={-1}>{journey.title}</h2>
      <div className="dcc-directions-meta">
        {walking ? <><Footprints size={15} /><strong>{journey.duration ? `About ${Math.ceil(journey.duration / 60)} min` : 'Walking route'}</strong>{journey.distance ? <span> · {(journey.distance / 1000).toFixed(1)} km</span> : null}<span className="dcc-meta-separator">·</span><span>No transit fare</span></> : <>{modeIcon(journey.vehicle ?? 'bus')}<span>{journey.subtitle}</span></>}
      </div>
      {!journey.complete && <p className="dcc-route-warning">Partial route · confirm boarding points and fares.</p>}
      {connectionsBusy && <p className="dcc-route-warning" role="status">Finding walking connections…</p>}
    </div>
    <ol className={`dcc-timeline${walking ? ' dcc-timeline-walking' : ''}`} aria-label="Journey steps">
      {journey.steps.map((step, index) => {
        const open = expanded === index
        const focus = journeyStepFocus(journey, index, from, to)
        const distanceOnly = step.kind === 'walk' && /^\d+(?:\.\d+)?\s*(?:m|km)$/.test(step.description.trim())
        const restriction = step.caution && /\b(eligib\w*|resident\w*|student\w*|ID|identification|require\w*|restrict\w*|passengers? only)\b/i.test(step.caution)
        const expandable = Boolean((step.description && !distanceOnly) || step.caution || focus)
        const label = <><span className="dcc-timeline-marker" aria-hidden="true">{index === 0 ? 'A' : step.kind === 'arrival' ? 'B' : walking ? <span className="dcc-turn-dot" /> : modeIcon(step.kind)}</span><strong>{step.title}</strong>{distanceOnly && <span className="dcc-step-distance">{step.description}</span>}{expandable && (open ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}</>
        return <li key={`${journey.id}-${index}`} className={focusedIndex === index ? 'dcc-timeline-focused' : undefined}>
          {expandable ? <button type="button" className="dcc-timeline-heading" aria-expanded={open} aria-controls={open ? `${id}-step-${index}` : undefined} onClick={() => onExpand(open ? null : index)}>{label}</button> : <div className="dcc-timeline-heading">{label}</div>}
          {restriction && <p className="dcc-caution">{step.caution}</p>}
          {open && expandable && <div id={`${id}-step-${index}`} className="dcc-timeline-body">
            {step.description && !distanceOnly && <p>{step.description}</p>}
            {step.caution && !restriction && <details className="dcc-step-note"><summary>Access & route notes</summary><p>{step.caution}</p></details>}
            {focus && <button type="button" className="cb-text-button" aria-pressed={focusedIndex === index} onClick={() => onShowStep(index)}><MapPin size={14} />{focus.areaOnly ? 'Show reference area' : 'Show on map'}</button>}
          </div>}
        </li>
      })}
    </ol>
    <details className="dcc-route-details">
      <summary>Route details & limitations</summary>
      <dl><div><dt>Fare</dt><dd>{journey.fare}</dd></div><div><dt>Coverage</dt><dd>{mapPathState(journey).label}</dd></div><div><dt>Status</dt><dd>{journey.status}</dd></div></dl>
      {!journey.complete && <p>Partial transit plan · total time and fare unavailable.</p>}
      {journey.walking && <p>{journey.walking.mapped} of {journey.walking.total} walking connections mapped{journey.walking.mapped < journey.walking.total ? ' · check the remaining approach locally' : ''}.</p>}
      {walking && <p>The walking path is shown as a whole. Individual turns without separate geometry have no map highlight.</p>}
      <p>{journey.geometryLabel}</p>
    </details>
  </>
}

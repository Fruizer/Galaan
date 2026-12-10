import { useEffect, useId, useRef, useState } from 'react'
import { LoaderCircle, MapPin, X } from 'lucide-react'
import { searchPlaces } from './geoapify'
import type { Place } from './types'

type Props = { label: string; value: Place | null; initialQuery?: string; onChange: (value: Place | null) => void; onEdit: () => void; onPick: () => void; onFocus?: () => void }

export function PlaceField({ label, value, initialQuery = '', onChange, onEdit, onPick, onFocus }: Props) {
  const id = useId()
  const [draft, setText] = useState(initialQuery)
  const text = value?.name ?? draft
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<Place[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState(-1)
  const wrapper = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open || text.trim().length < 3 || text === value?.name) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      searchPlaces(text, controller.signal).then((places) => {
        if (!controller.signal.aborted) { setResults(places); setBusy(false) }
      }).catch((e: unknown) => {
        if (!controller.signal.aborted) { setError(e instanceof Error ? e.message : 'Search failed. Try again.'); setBusy(false) }
      })
    }, 500)
    return () => { clearTimeout(timeout); controller.abort() }
  }, [text, open, value?.name])

  useEffect(() => {
    function dismiss(event: PointerEvent) { if (!wrapper.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])

  function choose(place: Place) { onChange(place); setText(''); setResults([]); setError(''); setBusy(false); setOpen(false); setActive(-1); input.current?.focus() }
  return <div className="cb-place" ref={wrapper} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false) }}>
    <label htmlFor={id}>{label}</label>
    <div className="cb-input-wrap">
      <span className={`cb-endpoint ${label === 'From' ? 'cb-origin-dot' : 'cb-destination-dot'}`} aria-hidden="true" />
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={`${id}-results`} aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off" spellCheck={false} value={text} placeholder={label === 'From' ? 'Address or starting place' : 'Where are you heading?'}
        onFocus={() => { setOpen(true); setBusy(!value && text.trim().length >= 3); onFocus?.() }}
        onChange={(e) => { const next = e.target.value; if (value) onChange(null); onEdit(); setText(next); setResults([]); setActive(-1); setError(''); setBusy(next.trim().length >= 3); setOpen(true) }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); return }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); setActive((index) => Math.max(0, Math.min(results.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)))) }
          if (e.key === 'Enter' && open && results[active]) { e.preventDefault(); choose(results[active]) }
          else if (e.key === 'Enter' && !value) e.preventDefault()
        }} />
      {text && <button className="cb-clear" type="button" aria-label={`Clear ${label.toLowerCase()} place`} onClick={() => { onChange(null); onEdit(); setText(''); setResults([]); setBusy(false); setError(''); input.current?.focus() }}><X size={15} /></button>}
    </div>
    {value && <span className="cb-address" title={value.address}>{value.address}</span>}
    {open && <div className="cb-suggestions">
      <button className="cb-pick-option" type="button" onClick={() => { setOpen(false); onPick() }}><MapPin size={16} />Choose {label.toLowerCase()} pin on map</button>
      <ul id={`${id}-results`} role="listbox" aria-label={`${label} suggestions`}>
        {results.map((place, index) => <li id={`${id}-${index}`} key={place.id} role="option" aria-selected={active === index} className={active === index ? 'cb-suggestion-active' : ''} onPointerDown={(e) => e.preventDefault()} onClick={() => choose(place)}>
          <MapPin size={16} aria-hidden="true" /><span><strong>{place.name}</strong><small>{place.address}</small></span>
        </li>)}
      </ul>
      <div className="cb-search-state" role="status">{busy ? <><LoaderCircle size={14} className="cb-spin" /> Searching places…</> : error || (text.trim().length < 3 ? 'Type at least 3 characters, or choose a pin.' : text === value?.name ? 'You can refine this place or choose another pin.' : results.length ? 'Choose a match and check its map pin.' : 'No matches. Try a landmark or choose a pin.')}</div>
    </div>}
  </div>
}

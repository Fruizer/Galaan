import { useEffect, useId, useRef, useState } from 'react'
import { LoaderCircle, MapPin, X } from 'lucide-react'
import { searchPlaces } from './geoapify'
import type { Place } from './types'

type Props = { label: string; value: Place | null; initialQuery?: string; onChange: (value: Place | null) => void; onEdit: () => void; onPick: () => void; onFocus?: () => void }

export function PlaceField({ label, value, initialQuery = '', onChange, onEdit, onPick, onFocus }: Props) {
  const id = useId()
  const [draft, setText] = useState(initialQuery)
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<Place[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState(-1)
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 720px)').matches)
  const wrapper = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const draftBeforeSearch = useRef(initialQuery)
  const mobileSearch = mobile && open
  const text = mobileSearch ? draft : value?.name ?? draft

  useEffect(() => {
    const query = window.matchMedia('(max-width: 720px)')
    const update = () => setMobile(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  // Safari can resize only the visual viewport when the keyboard opens.
  // Keep both the input and the scrollable matches inside that visible area.
  useEffect(() => {
    if (!mobileSearch) return
    const viewport = window.visualViewport
    const element = wrapper.current
    let frame = 0
    const measure = () => {
      if (!element) return
      element.style.setProperty('--cb-search-top', `${viewport?.offsetTop ?? 0}px`)
      element.style.setProperty('--cb-search-height', `${viewport?.height ?? window.innerHeight}px`)
    }
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure) }
    measure()
    viewport?.addEventListener('resize', update)
    viewport?.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    return () => {
      cancelAnimationFrame(frame)
      viewport?.removeEventListener('resize', update)
      viewport?.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      element?.style.removeProperty('--cb-search-top')
      element?.style.removeProperty('--cb-search-height')
    }
  }, [mobileSearch])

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

  useEffect(() => {
    if (active >= 0) wrapper.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function closeSearch(committed = false) {
    setOpen(false)
    setActive(-1)
    if (mobile) {
      setResults([])
      setError('')
      setBusy(false)
      if (!committed) setText(draftBeforeSearch.current)
      input.current?.blur()
      wrapper.current?.closest('form')?.focus({ preventScroll: true })
    }
  }
  function choose(place: Place) { onChange(place); setText(''); setResults([]); setError(''); setBusy(false); closeSearch(true); if (!mobile) input.current?.focus() }
  return <div className={`cb-place${mobileSearch ? ' cb-place-searching' : ''}`} ref={wrapper}
    role={mobileSearch ? 'dialog' : undefined} aria-modal={mobileSearch || undefined} aria-label={mobileSearch ? `${label === 'From' ? 'Starting point' : 'Destination'} search` : undefined}
    onKeyDown={(event) => {
      if (mobileSearch && event.key === 'Escape') { event.preventDefault(); closeSearch(); return }
      if (!mobileSearch || event.key !== 'Tab') return
      const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input'))
      const first = controls[0], last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false) }}>
    {mobileSearch && <div className="cb-search-toolbar"><strong>{label === 'From' ? 'Where are you starting?' : 'Where are you heading?'}</strong><button type="button" className="cb-search-cancel" onClick={() => closeSearch()}>Cancel</button></div>}
    <label htmlFor={id}>{label}</label>
    <div className="cb-input-wrap">
      <span className={`cb-endpoint ${label === 'From' ? 'cb-origin-dot' : 'cb-destination-dot'}`} aria-hidden="true" />
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={`${id}-results`} aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off" enterKeyHint="search" spellCheck={false} value={text} placeholder={label === 'From' ? (mobile ? 'Starting place' : 'Address or starting place') : (mobile ? 'Destination' : 'Where are you heading?')}
        onFocus={() => { if (mobile && !open) { draftBeforeSearch.current = draft; setText(value?.name ?? draft) } setOpen(true); setBusy(!value && text.trim().length >= 3); onFocus?.() }}
        onChange={(e) => { const next = e.target.value; if (!mobile) { if (value) onChange(null); onEdit() } setText(next); setResults([]); setActive(-1); setError(''); setBusy(next.trim().length >= 3); setOpen(true) }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { closeSearch(); return }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); setActive((index) => Math.max(0, Math.min(results.length - 1, index + (e.key === 'ArrowDown' ? 1 : -1)))) }
          if (e.key === 'Enter' && open && results[active]) { e.preventDefault(); choose(results[active]) }
          else if (e.key === 'Enter' && (!value || mobileSearch)) e.preventDefault()
        }} />
      {text && <button className="cb-clear" type="button" aria-label={mobileSearch ? 'Clear search text' : `Clear ${label.toLowerCase()} place`} onClick={() => { if (!mobile) { onChange(null); onEdit() } setText(''); setResults([]); setBusy(false); setError(''); input.current?.focus() }}><X size={15} /></button>}
    </div>
    {value && <span className="cb-address" title={value.address}>{value.address}</span>}
    {open && <div className="cb-suggestions">
      <button className="cb-pick-option" type="button" onClick={() => { closeSearch(); onPick() }}><MapPin size={16} />Choose {label.toLowerCase()} pin on map</button>
      {mobileSearch && value && !text.trim() && <button className="cb-clear-selection" type="button" onClick={() => { onChange(null); setText(''); setResults([]); setBusy(false); setError(''); closeSearch(true) }}>Clear selected {label === 'From' ? 'starting point' : 'destination'}</button>}
      <ul id={`${id}-results`} role="listbox" aria-label={`${label} suggestions`}>
        {results.map((place, index) => <li id={`${id}-${index}`} key={place.id} role="option" tabIndex={-1} aria-selected={active === index} className={active === index ? 'cb-suggestion-active' : ''} onPointerDown={(e) => { if (e.pointerType === 'mouse') e.preventDefault() }} onClick={() => choose(place)}>
          <MapPin size={16} aria-hidden="true" /><span><strong>{place.name}</strong><small>{place.address}</small></span>
        </li>)}
      </ul>
      <div className="cb-search-state" role="status">{busy ? <><LoaderCircle size={14} className="cb-spin" /> Searching places…</> : error || (text.trim().length < 3 ? 'Type at least 3 characters, or choose a pin.' : text === value?.name ? 'You can refine this place or choose another pin.' : results.length ? 'Choose a match and check its map pin.' : 'No matches. Try a landmark or choose a pin.')}</div>
    </div>}
  </div>
}

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Hash, MapPin, Navigation, Plus, UsersRound, X } from 'lucide-react'
import type { Circle, Gala, Member } from '../types'
import { AvatarContent } from './AvatarContent'
import { ModalFrame } from './ModalFrame'
// These date-only grouping helpers are already exercised by the mobile planner.
// Reuse their behavior without changing the mobile component or its styling.
import { galaHasQuorum, mobileDate as dateFromKey, mobileDateKey as dateKey, mobilePlannerGroups as groupGalas, type MobileGalaFilter as GalaFilter } from './mobilePlannerData'

interface DesktopPlannerProps {
  circles: Circle[]
  circle: Circle
  displayName: string
  month: Date
  today: string
  selectedDate: string | null
  selectedGalaId: string | null
  filter: GalaFilter
  details: ReactNode
  modalOpen: boolean
  error: string
  transition: object
  onDismissError: () => void
  onSelectCircle: (id: string) => void
  onSelectDate: (date: string | null) => void
  onShiftMonth: (amount: number) => void
  onToday: () => void
  onFilter: (filter: GalaFilter) => void
  onOpenGala: (gala: Gala) => void
  onCloseDetails: () => void
  onCreateGala: () => void
  onCreateCircle: () => void
  onJoinCircle: () => void
  onMembers: () => void
  onProfile: () => void
  onCommute: () => void
}

const monthLabel = (date: Date) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(date)
const longDate = (date: Date) => new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(date)

function DesktopGalaCard({ gala, members, onOpen, past = false }: { gala: Gala; members: Member[]; onOpen: () => void; past?: boolean }) {
  const going = gala.rsvps.filter((rsvp) => rsvp.status === 'going')
  const attendees = going.flatMap((rsvp) => {
    const member = members.find((person) => person.id === rsvp.memberId)
    return member ? [member] : []
  })
  const ownRsvp = gala.rsvps.find((rsvp) => rsvp.memberId === members.find((member) => member.isYou)?.id)
  const ready = galaHasQuorum(gala)
  const date = dateFromKey(gala.date)
  const response = ownRsvp?.status === 'going' ? 'You’re in' : ownRsvp?.status === 'maybe' ? 'Maybe' : ownRsvp?.status === 'not-going' ? 'Can’t go' : 'Details'

  return <article className={`dp-gala-card${ready && !past ? ' is-ready' : ''}`}>
    <button type="button" className="dp-gala-open" data-gala-id={gala.id} onClick={onOpen} aria-label={`${past ? 'Open recap' : 'View details'}: ${gala.title}, ${longDate(date)}`}>
      <span className="dp-gala-top"><span className="dp-date-stamp" aria-hidden="true"><small>{new Intl.DateTimeFormat('en-PH', { weekday: 'short' }).format(date)}</small><strong>{date.getDate()}</strong></span><span className="dp-gala-copy">
        <span className={`dp-gala-status${ready && !past ? ' is-ready' : ''}`}><i aria-hidden="true" />{past ? 'Recap' : ready ? 'May Kulay Na' : 'Drawing'}<span aria-hidden="true">·</span><span>{gala.vibe}</span></span>
        <strong className="dp-gala-title">{gala.title}</strong>
        <span className="dp-gala-meta"><Clock3 size={14} aria-hidden="true" />{gala.callTime} meet-up</span>
        {(gala.venue || gala.address) && <span className="dp-gala-meta"><MapPin size={14} aria-hidden="true" /><span>{gala.venue || gala.address}</span></span>}
      </span></span>
      <span className="dp-gala-bottom"><span className="dp-going-faces" aria-label={attendees.length ? attendees.map((member) => member.name).join(', ') : 'No RSVPs yet'}>{attendees.slice(0, 3).map((member) => <span className="dp-person" key={member.id} style={{ backgroundColor: member.color }}><AvatarContent src={member.avatarUrl} fallback={member.initials.slice(0, 1)} /></span>)}{!attendees.length && <UsersRound size={17} aria-hidden="true" />}</span><span className="dp-going-count">{going.length} / {gala.quorum} going</span><span className="dp-card-action">{!past && ownRsvp?.status === 'going' ? <Check size={14} aria-hidden="true" /> : <ArrowUpRight size={14} aria-hidden="true" />}{past ? 'Open recap' : response}</span></span>
    </button>
  </article>
}

export function DesktopPlanner({ circles, circle, displayName, month, today, selectedDate, selectedGalaId, filter, details, modalOpen, error, transition, onDismissError, onSelectCircle, onSelectDate, onShiftMonth, onToday, onFilter, onOpenGala, onCloseDetails, onCreateGala, onCreateCircle, onJoinCircle, onMembers, onProfile, onCommute }: DesktopPlannerProps) {
  const [circlesOpen, setCirclesOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const closeDetailsRef = useRef<HTMLButtonElement>(null)
  const previousSelection = useRef<string | null>(null)
  const feedTitleId = useId()
  const inspectorTitleId = useId()
  const currentMember = circle.members.find((member) => member.isYou)
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'Y'
  const groups = groupGalas(circle.galas, today, month, selectedDate, filter)
  const selectedPastDay = Boolean(selectedDate && selectedDate < today)
  const eventsByDate = new Map<string, Gala[]>()
  circle.galas.forEach((gala) => eventsByDate.set(gala.date, [...(eventsByDate.get(gala.date) ?? []), gala]))
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysThisMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((firstWeekday + daysThisMonth) / 7) * 7 }, (_, index) => {
    const day = index - firstWeekday + 1
    return day > 0 && day <= daysThisMonth ? new Date(month.getFullYear(), month.getMonth(), day, 12) : null
  })
  const heading = selectedDate ? new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(dateFromKey(selectedDate)) : 'Coming up'

  useEffect(() => {
    const previous = previousSelection.current
    previousSelection.current = selectedGalaId
    if (selectedGalaId) closeDetailsRef.current?.focus()
    else if (previous) {
      const card = [...(rootRef.current?.querySelectorAll<HTMLButtonElement>('[data-gala-id]') ?? [])].find((element) => element.dataset.galaId === previous && element.getClientRects().length > 0)
      ;(card ?? rootRef.current?.querySelector<HTMLButtonElement>('[data-calendar-today]'))?.focus()
    }
  }, [selectedGalaId])

  function afterPickingCircle(action: () => void) {
    setCirclesOpen(false)
    action()
  }

  const renderCards = (galas: Gala[], past = false) => <div className="dp-gala-list">{galas.map((gala) => <DesktopGalaCard key={gala.id} gala={gala} members={circle.members} onOpen={() => onOpenGala(gala)} past={past} />)}</div>

  return <>
    <div className="desktop-planner" ref={rootRef} inert={modalOpen || circlesOpen} onKeyDown={(event) => { if (event.key === 'Escape' && selectedGalaId && !modalOpen && !circlesOpen) { event.preventDefault(); onCloseDetails() } }}>
      <header className="dp-topbar">
        <a className="brand-lockup" href="#home" aria-label="Galaan home" onClick={(event) => { event.preventDefault(); onToday() }}><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span>galaan</span></a>
        <nav className="dp-sections" aria-label="Galaan sections"><a href="#home" aria-current="page" onClick={(event) => { event.preventDefault(); onToday() }}><CalendarDays size={17} aria-hidden="true" />Calendar</a><a href="#commute" onClick={(event) => { event.preventDefault(); onCommute() }}><Navigation size={17} aria-hidden="true" />Commute</a></nav>
        <div className="dp-toolbar-actions"><button type="button" className="dp-circle-trigger" aria-haspopup="dialog" aria-expanded={circlesOpen} aria-label={`Your circles. Current circle: ${circle.name}`} onClick={() => setCirclesOpen(true)}><span className="dp-circle-dot" style={{ backgroundColor: circle.color }} /><span>{circle.name}</span><ChevronDown size={15} aria-hidden="true" /></button><button className="dp-profile-button" type="button" aria-label={`Your profile: ${displayName}`} onClick={onProfile}><span className="dp-person" style={{ backgroundColor: currentMember?.color ?? '#bd684d' }}><AvatarContent src={currentMember?.avatarUrl} fallback={initials} /></span></button><button className="dp-primary" type="button" onClick={onCreateGala}><Plus size={17} aria-hidden="true" />Plan a gala</button></div>
      </header>
      <main id="home" className="dp-main">
        {error && <div className="dp-error" role="alert"><span>{error}</span><button type="button" onClick={onDismissError} aria-label="Dismiss message"><X size={18} /></button></div>}
        <div className="dp-welcome"><div><p className="dp-eyebrow">{circle.name} · {circle.members.length} {circle.members.length === 1 ? 'friend' : 'friends'}</p><h1>Make time for your people.</h1><p className="dp-subtitle">Good plans deserve more than “G, maybe.”</p></div><button type="button" className="dp-text-button" onClick={onMembers}><UsersRound size={17} aria-hidden="true" />Members & invites</button></div>
        <div className="dp-columns">
          <div className="dp-calendar-column"><section className="dp-calendar" aria-label="Circle calendar"><div className="dp-calendar-heading"><h2>{monthLabel(month)}</h2><div className="dp-month-nav"><button type="button" aria-label="Previous month" onClick={() => onShiftMonth(-1)}><ChevronLeft size={17} /></button><button type="button" className="dp-calendar-today" data-calendar-today onClick={onToday}>Today</button><button type="button" aria-label="Next month" onClick={() => onShiftMonth(1)}><ChevronRight size={17} /></button></div></div><div className="dp-calendar-grid" role="group" aria-label="Choose a date">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span className="dp-weekday" key={day} aria-hidden="true">{day}</span>)}{cells.map((date, index) => {
            if (!date) return <span className="dp-calendar-blank" key={`blank-${index}`} aria-hidden="true" />
            const key = dateKey(date)
            const dayGalas = eventsByDate.get(key) ?? []
            return <button key={key} type="button" className={`dp-day${key === today ? ' is-today' : ''}`} aria-current={key === today ? 'date' : undefined} aria-pressed={selectedDate === key} aria-label={`${longDate(date)}${dayGalas.length ? `, ${dayGalas.length} ${dayGalas.length === 1 ? 'gala' : 'galas'}` : ''}`} onClick={() => onSelectDate(selectedDate === key ? null : key)}><strong>{date.getDate()}</strong><span className="dp-day-dots" aria-hidden="true">{dayGalas.slice(0, 3).map((gala) => <i key={gala.id} className={galaHasQuorum(gala) ? 'is-ready' : ''} />)}</span>{dayGalas.length > 0 && <small>{dayGalas.length} {dayGalas.length === 1 ? 'plan' : 'plans'}</small>}</button>
          })}</div><div className="dp-calendar-legend"><span><i aria-hidden="true" />Drawing</span><span><i className="is-ready" aria-hidden="true" />May Kulay Na</span><span>Choose a day to filter</span></div></section><button type="button" className="dp-members-strip" onClick={onMembers}><span className="dp-members-faces">{circle.members.slice(0, 4).map((member) => <span key={member.id} className="dp-person" style={{ backgroundColor: member.color }}><AvatarContent src={member.avatarUrl} fallback={member.initials.slice(0, 1)} /></span>)}</span><span><strong>In the circle</strong><small>{circle.members.length} {circle.members.length === 1 ? 'friend' : 'friends'} · Members & invites</small></span><ChevronRight size={18} aria-hidden="true" /></button></div>
          {details ? <aside className="dp-inspector" aria-labelledby={inspectorTitleId}><header className="dp-inspector-header"><h2 id={inspectorTitleId}>Gala details</h2><button type="button" ref={closeDetailsRef} className="dp-text-button" onClick={onCloseDetails}><X size={15} aria-hidden="true" />Close</button></header>{details}</aside> : <section className="dp-agenda" aria-labelledby={feedTitleId}>
            <div className="dp-section-heading"><h2 id={feedTitleId}>{heading}</h2>{selectedDate ? <button type="button" className="dp-text-button" onClick={() => onSelectDate(null)}>Clear date</button> : <span className="dp-count">{groups.upcomingCount} {groups.upcomingCount === 1 ? 'plan' : 'plans'}</span>}</div>
            <div className="dp-filters" role="group" aria-label="Filter galas by quorum status">{([['all', 'All plans'], ['drawing', 'Drawing'], ['color', 'May Kulay Na']] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => onFilter(value)}>{label}</button>)}</div>
            <span className="dp-visually-hidden" aria-live="polite">{selectedPastDay ? groups.pastCount : groups.upcomingCount} matching {selectedPastDay ? 'past' : 'upcoming'} galas.</span>
            {selectedPastDay ? groups.past.map(([key, galas]) => <div key={key}>{renderCards(galas, true)}</div>) : <>{renderCards(groups.current)}{groups.future.map(([key, galas]) => <section key={key} className="dp-future-month" aria-label={monthLabel(dateFromKey(`${key}-01`))}><h3>{monthLabel(dateFromKey(`${key}-01`))}</h3>{renderCards(galas)}</section>)}</>}
            {(selectedPastDay ? !groups.pastCount : !groups.upcomingCount) && <div className="dp-empty"><h3>{selectedPastDay ? 'No gala on that day.' : filter !== 'all' ? 'No plans match this filter.' : 'A little room for a gala.'}</h3><p>{selectedDate ? 'Choose another day or clear the date.' : filter !== 'all' ? 'Try All plans, or start something new.' : 'Pick a date and bring the barkada together.'}</p>{!selectedPastDay && <button type="button" className="dp-text-button" onClick={onCreateGala}>Plan something<Plus size={15} aria-hidden="true" /></button>}</div>}
            {!selectedDate && groups.pastCount > 0 && <details key={circle.id} className="dp-archive"><summary><span>Past galas<small>{groups.pastCount} saved {groups.pastCount === 1 ? 'plan' : 'plans'}</small></span><ChevronDown size={17} aria-hidden="true" /></summary><div className="dp-archive-months">{groups.past.map(([key, galas]) => <details key={key}><summary><span>{monthLabel(dateFromKey(`${key}-01`))}<small>{galas.length} {galas.length === 1 ? 'gala' : 'galas'}</small></span><ChevronDown size={15} aria-hidden="true" /></summary>{renderCards(galas, true)}</details>)}</div></details>}
          </section>}
        </div>
      </main>
    </div>
    {circlesOpen && <ModalFrame title="Your circles" subtitle="A place for every barkada." onClose={() => setCirclesOpen(false)} transition={transition} className="desktop-circle-picker"><div className="dp-circle-list">{circles.map((item) => <button type="button" key={item.id} aria-pressed={item.id === circle.id} onClick={() => afterPickingCircle(() => onSelectCircle(item.id))}><span className="dp-circle-mark" style={{ backgroundColor: item.color }} /><span><strong>{item.name}</strong><small>{item.members.length} {item.members.length === 1 ? 'friend' : 'friends'}</small></span>{item.id === circle.id ? <Check size={18} aria-hidden="true" /> : <ChevronRight size={17} aria-hidden="true" />}</button>)}</div><div className="dp-circle-actions"><button type="button" onClick={() => afterPickingCircle(onJoinCircle)}><Hash size={16} aria-hidden="true" />Join with a code</button><button type="button" onClick={() => afterPickingCircle(onCreateCircle)}><Plus size={16} aria-hidden="true" />Create a circle</button></div></ModalFrame>}
  </>
}

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Hash, MapPin, Navigation, Plus, UserRound, UsersRound, ArrowUpRight } from 'lucide-react'
import type { Circle, Gala, Member } from '../types'
import { AvatarContent } from './AvatarContent'
import { ModalFrame } from './ModalFrame'
import { galaHasQuorum, mobileDate, mobileDateKey, mobilePlannerGroups, mobileWeekDates, type MobileGalaFilter } from './mobilePlannerData'

interface MobilePlannerProps {
  circles: Circle[]
  circle: Circle
  displayName: string
  month: Date
  today: string
  selectedDate: string | null
  filter: MobileGalaFilter
  details: ReactNode
  modalOpen: boolean
  error: string
  transition: object
  onDismissError: () => void
  onSelectCircle: (id: string) => void
  onSelectDate: (date: string | null) => void
  onShiftMonth: (amount: number) => void
  onToday: () => void
  onFilter: (filter: MobileGalaFilter) => void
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
const dayLabel = (date: Date) => new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(date)

function MobileGalaCard({ gala, members, onOpen, past = false }: { gala: Gala; members: Member[]; onOpen: () => void; past?: boolean }) {
  const going = gala.rsvps.filter((rsvp) => rsvp.status === 'going')
  const people = going.flatMap((rsvp) => {
    const member = members.find((person) => person.id === rsvp.memberId)
    return member ? [member] : []
  })
  const ownRsvp = gala.rsvps.find((rsvp) => rsvp.memberId === members.find((member) => member.isYou)?.id)
  const ready = galaHasQuorum(gala)
  const date = mobileDate(gala.date)
  const response = ownRsvp?.status === 'going' ? 'You’re in' : ownRsvp?.status === 'maybe' ? 'Maybe' : ownRsvp?.status === 'not-going' ? 'Can’t go' : 'Details'

  return <article className={`mp-gala${ready && !past ? ' mp-gala-ready' : ''}`}>
    <button type="button" className="mp-gala-open" onClick={onOpen} aria-label={`${past ? 'Open recap' : 'View details'}: ${gala.title}, ${dayLabel(date)}`}>
      <span className="mp-gala-top">
        <span className="mp-date-stamp" aria-hidden="true"><span>{new Intl.DateTimeFormat('en-PH', { weekday: 'short' }).format(date)}</span><strong>{date.getDate()}</strong></span>
        <span className="mp-gala-copy">
          <span className={`mp-gala-status${ready || past ? ' is-ready' : ''}`}><i aria-hidden="true" />{past ? 'Recap' : ready ? 'May Kulay Na' : 'Drawing'}<span aria-hidden="true">·</span><span>{gala.vibe}</span></span>
          <strong className="mp-gala-title">{gala.title}</strong>
          <span className="mp-gala-meta"><Clock3 size={14} aria-hidden="true" />{gala.callTime} meet-up</span>
          {(gala.venue || gala.address) && <span className="mp-gala-meta"><MapPin size={14} aria-hidden="true" /><span>{gala.venue || gala.address}</span></span>}
        </span>
      </span>
      <span className="mp-gala-bottom">
        <span className="mp-going-faces" aria-label={people.length ? people.map((member) => member.name).join(', ') : 'No RSVPs yet'}>{people.slice(0, 3).map((member) => <span className="mp-person" key={member.id} style={{ backgroundColor: member.color }}><AvatarContent src={member.avatarUrl} fallback={member.initials.slice(0, 1)} /></span>)}{!people.length && <UsersRound size={18} aria-hidden="true" />}</span>
        <span className="mp-going-count">{going.length} / {gala.quorum} going</span>
        <span className="mp-card-action">{!past && ownRsvp?.status === 'going' ? <Check size={14} aria-hidden="true" /> : <ArrowUpRight size={14} aria-hidden="true" />}{past ? 'Recap' : response}</span>
      </span>
    </button>
  </article>
}

export function MobilePlanner({ circles, circle, displayName, month, today, selectedDate, filter, details, modalOpen, error, transition, onDismissError, onSelectCircle, onSelectDate, onShiftMonth, onToday, onFilter, onOpenGala, onCloseDetails, onCreateGala, onCreateCircle, onJoinCircle, onMembers, onProfile, onCommute }: MobilePlannerProps) {
  const [monthExpanded, setMonthExpanded] = useState(false)
  const [circlesOpen, setCirclesOpen] = useState(false)
  const [footerHeight, setFooterHeight] = useState<number>()
  const footerRef = useRef<HTMLElement>(null)
  const datesId = useId()
  const feedTitleId = useId()
  const currentMember = circle.members.find((member) => member.isYou)
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'Y'
  const groups = mobilePlannerGroups(circle.galas, today, month, selectedDate, filter)
  const viewIsCurrentMonth = mobileDateKey(month).slice(0, 7) === today.slice(0, 7)
  const dateIsPast = Boolean(selectedDate && selectedDate < today)
  const eventsByDate = new Map<string, Gala[]>()
  circle.galas.forEach((gala) => eventsByDate.set(gala.date, [...(eventsByDate.get(gala.date) ?? []), gala]))
  const weekDates = mobileWeekDates(month, today, selectedDate)
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const monthDates = Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1, 12))
  const heading = selectedDate ? new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'short', day: 'numeric' }).format(mobileDate(selectedDate)) : viewIsCurrentMonth ? 'Coming up' : `${new Intl.DateTimeFormat('en-PH', { month: 'long' }).format(month)} galas`

  useEffect(() => {
    const footer = footerRef.current
    if (!footer) return
    const update = () => setFooterHeight(footer.getBoundingClientRect().height)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(footer)
    return () => observer.disconnect()
  }, [])

  function dateButton(date: Date, compact: boolean) {
    const key = mobileDateKey(date)
    const galas = eventsByDate.get(key) ?? []
    return <button key={key} type="button" className={`mp-day${key === today ? ' is-today' : ''}${galas.length ? ' has-galas' : ''}`} aria-label={`${dayLabel(date)}${galas.length ? `, ${galas.length} ${galas.length === 1 ? 'gala' : 'galas'}` : ''}`} aria-current={key === today ? 'date' : undefined} aria-pressed={selectedDate === key} onClick={() => onSelectDate(selectedDate === key ? null : key)}>
      {compact && <span>{new Intl.DateTimeFormat('en-PH', { weekday: 'short' }).format(date).slice(0, 2)}</span>}<strong>{date.getDate()}</strong><i aria-hidden="true" />
    </button>
  }

  function dismissCircles(action: () => void) {
    setCirclesOpen(false)
    action()
  }

  return <>
    <div className="mobile-planner" style={footerHeight ? { '--mp-footer-height': `${footerHeight}px` } as CSSProperties : undefined} inert={Boolean(circlesOpen || details || modalOpen)}>
      <header className="mp-header">
        <a className="brand-lockup" href="#home" aria-label="Galaan home" onClick={(event) => { event.preventDefault(); onToday() }}><span className="brand-mark" aria-hidden="true"><span /><span /><span /></span><span>galaan</span></a>
        <button type="button" className="mp-circle-trigger" aria-haspopup="dialog" aria-expanded={circlesOpen} onClick={() => setCirclesOpen(true)} aria-label={`Your circles. Current circle: ${circle.name}`}><span className="mp-circle-dot" style={{ backgroundColor: circle.color }} /><span>{circle.name}</span><ChevronDown size={15} aria-hidden="true" /></button>
        <button type="button" className="mp-profile" onClick={onProfile} aria-label="Your profile"><span className="mp-person" style={{ backgroundColor: currentMember?.color ?? '#bd684d' }}><AvatarContent src={currentMember?.avatarUrl} fallback={initials} /></span></button>
      </header>
      <main id="home" className="mp-main">
        {error && <div className="mp-error" role="alert"><span>{error}</span><button type="button" onClick={onDismissError} aria-label="Dismiss message">×</button></div>}
        <div className="mp-intro"><p className="mp-eyebrow">Your people, your plans</p><h1>Make time for<br />your people.</h1><p className="mp-tagline">Good plans deserve more than “G, maybe.”</p></div>
        <section className="mp-calendar" aria-label="Circle calendar">
          <div className="mp-calendar-heading"><h2>{monthLabel(month)}</h2><div className="mp-calendar-actions">{(!viewIsCurrentMonth || selectedDate) && <button className="mp-text" type="button" onClick={onToday}>Today</button>}<button className="mp-text" type="button" aria-expanded={monthExpanded} aria-controls={datesId} onClick={() => setMonthExpanded((expanded) => !expanded)}>{monthExpanded ? 'Week' : 'Month'}<ChevronDown size={16} className={monthExpanded ? 'mp-chevron-open' : ''} aria-hidden="true" /></button></div></div>
          <div id={datesId}>
            {monthExpanded ? <><div className="mp-month-navigation"><button type="button" className="mp-icon" aria-label="Previous month" onClick={() => onShiftMonth(-1)}><ChevronLeft size={18} /></button><span className="mp-note">Tap a date to filter</span><button type="button" className="mp-icon" aria-label="Next month" onClick={() => onShiftMonth(1)}><ChevronRight size={18} /></button></div><div className="mp-days mp-month-days">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span className="mp-weekday" key={day} aria-hidden="true">{day.slice(0, 2)}</span>)}{Array.from({ length: firstWeekday }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}{monthDates.map((date) => dateButton(date, false))}</div></> : <div className="mp-days" role="group" aria-label="Choose a day">{weekDates.map((date) => dateButton(date, true))}</div>}
          </div>
          {!selectedDate && <p className="mp-calendar-note">{monthExpanded ? `${circle.galas.filter((gala) => gala.date.startsWith(mobileDateKey(month).slice(0, 7))).length} plans this month` : `${new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(weekDates[0])} – ${new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(weekDates[6])}`}<span>{monthExpanded ? 'Month view' : viewIsCurrentMonth ? 'Next 7 days' : 'Week view'}</span></p>}
        </section>
        <section className="mp-feed" aria-labelledby={feedTitleId}>
          <div className="mp-section-heading"><h2 id={feedTitleId}>{heading}</h2>{selectedDate ? <button type="button" className="mp-text" onClick={() => onSelectDate(null)}>Clear date</button> : <span className="mp-note">{groups.upcomingCount} {groups.upcomingCount === 1 ? 'plan' : 'plans'}</span>}</div>
          <div className="mp-filters" role="group" aria-label="Filter galas by quorum status">{([['all', 'All plans'], ['drawing', 'Drawing'], ['color', 'May Kulay Na']] as const).map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => onFilter(value)}>{label}</button>)}</div>
          <div className="mp-results" aria-live="polite" aria-atomic="true"><span className="mp-visually-hidden">{groups.upcomingCount} upcoming {groups.upcomingCount === 1 ? 'gala' : 'galas'}{selectedDate ? ` on ${dayLabel(mobileDate(selectedDate))}` : ''}{filter !== 'all' ? `, ${filter === 'color' ? 'May Kulay Na' : 'Drawing'}` : ''}.</span></div>
          <div className="mp-gala-list">{groups.current.map((gala) => <MobileGalaCard key={gala.id} gala={gala} members={circle.members} onOpen={() => onOpenGala(gala)} />)}</div>
          {groups.future.length > 0 && <section className="mp-future" aria-label="Upcoming months">{groups.future.map(([key, galas]) => <div key={key} className="mp-future-month"><h3>{monthLabel(mobileDate(`${key}-01`))}</h3><div className="mp-gala-list">{galas.map((gala) => <MobileGalaCard key={gala.id} gala={gala} members={circle.members} onOpen={() => onOpenGala(gala)} />)}</div></div>)}</section>}
          {!groups.upcomingCount && <div className="mp-empty"><CalendarDays size={24} aria-hidden="true" /><h3>{dateIsPast ? 'That day’s a memory now.' : filter !== 'all' ? 'No plans match this filter.' : 'A little room for a gala.'}</h3><p>{dateIsPast ? 'Open its recap in Past galas below.' : filter !== 'all' ? 'Try All plans, or start something new.' : selectedDate ? 'Nothing planned for this day yet.' : 'Pick a day and bring the barkada together.'}</p>{!dateIsPast && <button type="button" className="mp-text" onClick={onCreateGala}>Plan something<Plus size={16} /></button>}</div>}
        </section>
        {groups.pastCount > 0 && <details key={`${circle.id}-${selectedDate ?? 'all'}`} className="mp-archive" open={dateIsPast || undefined}><summary><span>Past galas<small>{groups.pastCount} {groups.pastCount === 1 ? 'gala' : 'galas'} · by month</small></span><ChevronDown size={18} aria-hidden="true" /></summary><div className="mp-archive-months">{groups.past.map(([key, galas]) => <details key={key} open={dateIsPast || undefined}><summary><span>{monthLabel(mobileDate(`${key}-01`))}<small>{galas.length} {galas.length === 1 ? 'gala' : 'galas'}</small></span><ChevronDown size={16} aria-hidden="true" /></summary><div className="mp-gala-list">{galas.map((gala) => <MobileGalaCard key={gala.id} gala={gala} members={circle.members} past onOpen={() => onOpenGala(gala)} />)}</div></details>)}</div></details>}
        <button type="button" className="mp-members-link" onClick={onMembers}><span className="mp-member-preview">{circle.members.slice(0, 4).map((member) => <span className="mp-person" key={member.id} style={{ backgroundColor: member.color }}><AvatarContent src={member.avatarUrl} fallback={member.initials.slice(0, 1)} /></span>)}</span><span><strong>In the circle</strong><small>{circle.members.length} {circle.members.length === 1 ? 'friend' : 'friends'} · Members & invites</small></span><ChevronRight size={18} aria-hidden="true" /></button>
      </main>
      <footer className="mp-bottom-bar" ref={footerRef}><button className="mp-plan-button" type="button" onClick={onCreateGala}><Plus size={19} strokeWidth={2.2} aria-hidden="true" />Plan a gala</button><nav className="mp-navigation" aria-label="Galaan sections"><a href="#home" aria-current="page" onClick={(event) => { event.preventDefault(); onToday(); window.scrollTo({ top: 0, behavior: 'instant' }) }}><CalendarDays size={21} aria-hidden="true" /><span>Calendar</span></a><a href="#commute" onClick={(event) => { event.preventDefault(); onCommute() }}><Navigation size={21} aria-hidden="true" /><span>Commute</span></a><button type="button" aria-haspopup="dialog" onClick={onProfile}><UserRound size={21} aria-hidden="true" /><span>You</span></button></nav></footer>
    </div>
    {circlesOpen && <ModalFrame title="Your circles" subtitle="A place for every barkada." onClose={() => setCirclesOpen(false)} transition={transition} className="mobile-circle-picker"><div className="mp-circle-list">{circles.map((item) => <button type="button" className="mp-circle-option" aria-pressed={item.id === circle.id} key={item.id} onClick={() => dismissCircles(() => onSelectCircle(item.id))}><span className="mp-circle-avatar" style={{ '--mp-circle-mark': item.color } as CSSProperties}><UsersRound size={20} aria-hidden="true" /></span><span><strong>{item.name}</strong><small>{item.members.length} {item.members.length === 1 ? 'friend' : 'friends'}</small></span>{item.id === circle.id ? <Check size={19} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}</button>)}</div><div className="mp-circle-utilities"><button type="button" onClick={() => dismissCircles(onMembers)}><UsersRound size={19} /><span>Members & invites<small>Share a link or circle code</small></span><ChevronRight size={18} /></button><button type="button" onClick={() => dismissCircles(onJoinCircle)}><Hash size={19} /><span>Join with a code</span><ChevronRight size={18} /></button><button type="button" onClick={() => dismissCircles(onCreateCircle)}><Plus size={19} /><span>Create a circle</span><ChevronRight size={18} /></button></div></ModalFrame>}
    {details && <div inert={modalOpen}><ModalFrame title="Gala details" onClose={onCloseDetails} transition={transition} className="mobile-gala-dialog">{details}</ModalFrame></div>}
  </>
}

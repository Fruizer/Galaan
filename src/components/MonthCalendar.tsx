import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Gala } from '../types'

interface MonthCalendarProps {
  month: Date
  galas: Gala[]
  selectedDate: string | null
  onSelectDate: (date: string | null) => void
  onShiftMonth: (amount: number) => void
}

const weekdayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function statusFor(gala: Gala) {
  return gala.rsvps.filter((rsvp) => rsvp.status === 'going').length >= gala.quorum ? 'color' : 'drawing'
}

export function MonthCalendar({ month, galas, selectedDate, onSelectDate, onShiftMonth }: MonthCalendarProps) {
  const [monthExpanded, setMonthExpanded] = useState(false)
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysThisMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((firstWeekday + daysThisMonth) / 7) * 7 }, (_, index) => {
    const day = index - firstWeekday + 1
    return day > 0 && day <= daysThisMonth ? new Date(month.getFullYear(), month.getMonth(), day) : null
  })
  const eventsByDate = new Map<string, Gala[]>()
  galas.forEach((gala) => eventsByDate.set(gala.date, [...(eventsByDate.get(gala.date) ?? []), gala]))
  const today = new Date()
  const todayIsInView = today.getFullYear() === month.getFullYear() && today.getMonth() === month.getMonth()
  const weekAnchor = selectedDate ? new Date(`${selectedDate}T12:00:00`) : todayIsInView ? today : new Date(month.getFullYear(), month.getMonth(), 1)
  const weekStart = new Date(weekAnchor.getFullYear(), weekAnchor.getMonth(), weekAnchor.getDate() - weekAnchor.getDay())
  const weekDates = Array.from({ length: 7 }, (_, index) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index))
  const monthPlanCount = galas.filter((gala) => gala.date.startsWith(`${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-`)).length

  return (
    <section className={`calendar-panel${monthExpanded ? ' month-expanded' : ''}`} aria-label="Circle calendar">
      <div className="calendar-heading">
        <div className="calendar-heading-title"><CalendarDays size={17} strokeWidth={1.8} /><h2>{new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(month)}</h2></div>
        <div className="calendar-heading-actions">
          <div className="calendar-nav" aria-label="Calendar month navigation">
            <button type="button" aria-label="Previous month" onClick={() => onShiftMonth(-1)}><ChevronLeft size={17} /></button>
            <button type="button" aria-label="Next month" onClick={() => onShiftMonth(1)}><ChevronRight size={17} /></button>
          </div>
          <button className="calendar-expand" type="button" aria-expanded={monthExpanded} onClick={() => setMonthExpanded((expanded) => !expanded)}>{monthExpanded ? 'Show week' : 'Full month'}</button>
        </div>
      </div>
      <div className="calendar-week-strip" role="group" aria-label="Choose a day">
        {weekDates.map((date) => {
          const key = dateKey(date)
          const dayGalas = eventsByDate.get(key) ?? []
          const isSelected = selectedDate === key
          const isToday = dateKey(today) === key
          const isInMonth = date.getMonth() === month.getMonth()
          return <button key={key} type="button" className={`calendar-week-day${isSelected ? ' selected' : ''}${isToday ? ' is-today' : ''}${!isInMonth ? ' outside-month' : ''}${dayGalas.length ? ' has-events' : ''}`} aria-label={`${new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric' }).format(date)}${dayGalas.length ? `, ${dayGalas.length} ${dayGalas.length === 1 ? 'gala' : 'galas'}` : ''}`} aria-pressed={isSelected} onClick={() => onSelectDate(isSelected ? null : key)}>
            <span>{weekdayLabels[date.getDay()]}</span><strong>{date.getDate()}</strong><i aria-hidden="true" />
          </button>
        })}
      </div>
      <p className="calendar-compact-note">{monthPlanCount} {monthPlanCount === 1 ? 'plan' : 'plans'} on your calendar</p>
      <div className="calendar-weekdays" aria-hidden="true">{weekdayLabels.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="calendar-days">
        {cells.map((date, index) => {
          if (!date) return <span className="calendar-blank" key={`blank-${index}`} />
          const key = dateKey(date)
          const dayGalas = eventsByDate.get(key) ?? []
          const isSelected = selectedDate === key
          const hasColor = dayGalas.some((gala) => statusFor(gala) === 'color')
          const hasDrawing = dayGalas.some((gala) => statusFor(gala) === 'drawing')
          const statusText = dayGalas.length ? dayGalas.map((gala) => statusFor(gala) === 'color' ? 'May Kulay Na' : 'Drawing').join(', ') : ''
          return <button key={key} type="button" className={`calendar-day${isSelected ? ' selected' : ''}${dayGalas.length ? ' has-events' : ''}${hasColor ? ' has-color' : ''}${hasDrawing ? ' has-drawing' : ''}`} aria-label={`${new Intl.DateTimeFormat('en-PH', { month: 'long', day: 'numeric' }).format(date)}${dayGalas.length ? `, ${dayGalas.length} ${dayGalas.length === 1 ? 'gala' : 'galas'}: ${statusText}` : ''}`} aria-pressed={isSelected} onClick={() => onSelectDate(isSelected ? null : key)}>
            <span className="day-number">{date.getDate()}</span>
            <span className="day-dots" aria-hidden="true">{dayGalas.slice(0, 3).map((gala) => <i key={gala.id} className={`day-dot ${statusFor(gala)}`} />)}</span>
          </button>
        })}
      </div>
      <div className="calendar-legend"><span><i className="legend-dot drawing" /> Drawing</span><span><i className="legend-dot color" /> May Kulay Na</span><span className="legend-hint">Tap a date to filter</span></div>
    </section>
  )
}

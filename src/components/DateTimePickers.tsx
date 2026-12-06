import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Clock3, X } from 'lucide-react'

interface DatePickerFieldProps {
  value: string
  onChange: (value: string) => void
  minDate?: string
}

interface TimePickerFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
}

function dateToValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function valueToDate(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function formatDate(value: string) {
  return valueToDate(value).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}

function formatTime(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

function PickerLayer({ anchorRef, onDismiss, className, children, initialFocusSelector }: {
  anchorRef: RefObject<HTMLButtonElement | null>
  onDismiss: () => void
  className: string
  children: ReactNode
  initialFocusSelector?: string
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })

  useLayoutEffect(() => {
    const place = () => {
      const anchor = anchorRef.current
      const panel = panelRef.current
      if (!anchor || !panel || window.innerWidth <= 720) return
      const anchorBox = anchor.getBoundingClientRect()
      const panelBox = panel.getBoundingClientRect()
      const left = Math.max(12, Math.min(anchorBox.left, window.innerWidth - panelBox.width - 12))
      const below = anchorBox.bottom + 8
      const top = below + panelBox.height <= window.innerHeight - 12
        ? below
        : Math.max(12, anchorBox.top - panelBox.height - 8)
      setPosition({ top, left })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [anchorRef])

  useEffect(() => {
    function closeOnOutsidePointer(event: PointerEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      onDismiss()
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onDismiss()
        anchorRef.current?.focus()
      }
      if (event.key === 'Tab' && panelRef.current) {
        const focusable = [...panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), [tabindex="0"]')]
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer, true)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer, true)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [anchorRef, onDismiss])

  useEffect(() => {
    const first = (initialFocusSelector ? panelRef.current?.querySelector<HTMLElement>(initialFocusSelector) : null) ?? panelRef.current?.querySelector<HTMLElement>('button:not(:disabled)')
    first?.focus({ preventScroll: true })
  }, [initialFocusSelector])

  return createPortal(
    <div className="picker-layer" onPointerDown={(event) => { if (event.target === event.currentTarget) onDismiss() }}>
      <div ref={panelRef} className={`picker-popover ${className}`} style={position} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function DatePickerField({ value, onChange, minDate }: DatePickerFieldProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const today = dateToValue(new Date())
  const selected = valueToDate(value)
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1))

  useEffect(() => {
    if (open) setVisibleMonth(new Date(selected.getFullYear(), selected.getMonth(), 1))
  }, [open, value])

  const monthTitle = visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const monthStart = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1)
  const dayCount = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate()
  const leadingDays = monthStart.getDay()
  const selectedInMonth = selected.getFullYear() === visibleMonth.getFullYear() && selected.getMonth() === visibleMonth.getMonth()
  const previousMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1)
  const previousDisabled = Boolean(minDate && new Date(previousMonth.getFullYear(), previousMonth.getMonth() + 1, 0) < valueToDate(minDate))

  function moveMonth(amount: number) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1))
  }

  function chooseDate(next: string) {
    if (minDate && next < minDate) return
    onChange(next)
    setOpen(false)
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }

  function closePicker() {
    setOpen(false)
    window.requestAnimationFrame(() => triggerRef.current?.focus())
  }

  function moveDay(event: ReactKeyboardEvent<HTMLButtonElement>, date: Date) {
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    const offset = offsets[event.key]
    if (!offset) return
    event.preventDefault()
    const nextDate = new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset, 12)
    const nextValue = dateToValue(nextDate)
    if (minDate && nextValue < minDate) return
    if (nextDate.getMonth() !== visibleMonth.getMonth() || nextDate.getFullYear() !== visibleMonth.getFullYear()) {
      setVisibleMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1))
      window.setTimeout(() => document.querySelector<HTMLButtonElement>(`.calendar-picker-day[data-date="${nextValue}"]`)?.focus(), 0)
    } else {
      document.querySelector<HTMLButtonElement>(`.calendar-picker-day[data-date="${nextValue}"]`)?.focus()
    }
  }

  return <>
    <button ref={triggerRef} className="picker-field-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
      <CalendarDays size={17} aria-hidden="true" />
      <span>{formatDate(value)}</span>
      <ChevronDown className="picker-trigger-chevron" size={15} aria-hidden="true" />
    </button>
    {open && <PickerLayer anchorRef={triggerRef} onDismiss={() => setOpen(false)} className="date-picker-popover" initialFocusSelector=".calendar-picker-day.is-selected">
      <div className="picker-popover-heading">
        <div><strong>Choose a date</strong><span>{formatDate(value)}</span></div>
        <button className="picker-close" type="button" aria-label="Close date picker" onClick={closePicker}><X size={17} /></button>
      </div>
      <div className="calendar-picker-nav">
        <button type="button" aria-label="Previous month" disabled={previousDisabled} onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></button>
        <strong aria-live="polite">{monthTitle}</strong>
        <button type="button" aria-label="Next month" onClick={() => moveMonth(1)}><ChevronRight size={17} /></button>
      </div>
      <div className="calendar-picker-grid" role="grid" aria-label={monthTitle}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((weekday) => <span key={weekday} className="calendar-picker-weekday" role="columnheader" aria-label={weekday}>{weekday.slice(0, 1)}</span>)}
        {Array.from({ length: leadingDays }, (_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1
          const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day, 12)
          const dateValue = dateToValue(date)
          const isSelected = dateValue === value
          const isToday = dateValue === today
          const disabled = Boolean(minDate && dateValue < minDate)
          return <button key={dateValue} data-date={dateValue} tabIndex={isSelected || !selectedInMonth && day === 1 ? 0 : -1} type="button" role="gridcell" className={`calendar-picker-day${isSelected ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`} aria-label={date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} aria-pressed={isSelected} aria-current={isToday ? 'date' : undefined} disabled={disabled} onKeyDown={(event) => moveDay(event, date)} onClick={() => chooseDate(dateValue)}>{day}</button>
        })}
      </div>
      <div className="picker-popover-footer date-picker-footer">
        <span>{minDate ? 'Choose today or a future date.' : 'Choose the day for your gala.'}</span>
        <button type="button" className="picker-secondary-action" disabled={Boolean(minDate && today < minDate)} onClick={() => chooseDate(today)}>Today</button>
      </div>
    </PickerLayer>}
  </>
}

export function TimePickerField({ label, value, onChange }: TimePickerFieldProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [rawHour, rawMinute] = value.split(':').map(Number)
  const initialHour = Number.isFinite(rawHour) ? rawHour : 18
  const [hour, setHour] = useState(initialHour % 12 || 12)
  const [minute, setMinute] = useState(Number.isFinite(rawMinute) ? rawMinute : 0)
  const [period, setPeriod] = useState(initialHour >= 12 ? 'PM' : 'AM')

  useEffect(() => {
    if (!open) return
    setHour(initialHour % 12 || 12)
    setMinute(Number.isFinite(rawMinute) ? rawMinute : 0)
    setPeriod(initialHour >= 12 ? 'PM' : 'AM')
  }, [open, value, initialHour, rawMinute])

  const close = (restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus())
  }
  const shownHour = String(hour).padStart(2, '0')
  const shownMinute = String(minute).padStart(2, '0')

  function setNextTime() {
    const hour24 = hour % 12 + (period === 'PM' ? 12 : 0)
    onChange(`${String(hour24).padStart(2, '0')}:${shownMinute}`)
    close(true)
  }

  return <>
    <button ref={triggerRef} className="picker-field-trigger" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((current) => !current)}>
      <Clock3 size={17} aria-hidden="true" />
      <span>{formatTime(value)}</span>
      <ChevronDown className="picker-trigger-chevron" size={15} aria-hidden="true" />
    </button>
    {open && <PickerLayer anchorRef={triggerRef} onDismiss={close} className="time-picker-popover">
      <div className="picker-popover-heading">
        <div><strong>{label}</strong><span>Choose a time</span></div>
        <button className="picker-close" type="button" aria-label={`Close ${label.toLowerCase()} picker`} onClick={() => close(true)}><X size={17} /></button>
      </div>
      <div className="time-picker-preview" aria-live="polite">{hour}:{shownMinute} <span>{period}</span></div>
      <div className="time-picker-controls">
        <div className="time-wheel" aria-label="Hour">
          <span>Hour</span>
          <button type="button" aria-label="Previous hour" onClick={() => setHour((current) => current === 1 ? 12 : current - 1)}><ChevronUp size={19} /></button>
          <output aria-live="polite">{shownHour}</output>
          <button type="button" aria-label="Next hour" onClick={() => setHour((current) => current === 12 ? 1 : current + 1)}><ChevronDown size={19} /></button>
        </div>
        <div className="time-wheel" aria-label="Minute">
          <span>Minute</span>
          <button type="button" aria-label="Previous five minutes" onClick={() => setMinute((current) => (current + 55) % 60)}><ChevronUp size={19} /></button>
          <output aria-live="polite">{shownMinute}</output>
          <button type="button" aria-label="Next five minutes" onClick={() => setMinute((current) => (current + 5) % 60)}><ChevronDown size={19} /></button>
        </div>
        <div className="time-period" aria-label="AM or PM">
          <span>Period</span>
          {(['AM', 'PM'] as const).map((option) => <button key={option} type="button" className={period === option ? 'is-selected' : ''} aria-pressed={period === option} onClick={() => setPeriod(option)}>{option}{period === option && <Check size={14} />}</button>)}
        </div>
      </div>
      <div className="picker-popover-footer time-picker-footer">
        <button type="button" className="picker-secondary-action" onClick={() => close(true)}>Cancel</button>
        <button type="button" className="picker-primary-action" onClick={setNextTime}>Set time</button>
      </div>
    </PickerLayer>}
  </>
}

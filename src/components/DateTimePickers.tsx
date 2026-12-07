import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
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

const hourOptions = Array.from({ length: 12 }, (_, index) => index + 1)
const minuteOptions = Array.from({ length: 60 }, (_, index) => index)
const periodOptions = ['AM', 'PM'] as const
const TIME_WHEEL_ROW_HEIGHT = 44
const TIME_WHEEL_CYCLES = 9
const TIME_WHEEL_CENTER_CYCLE = Math.floor(TIME_WHEEL_CYCLES / 2)

function countHourBoundaryCrossings(fromIndex: number, toIndex: number) {
  if (toIndex > fromIndex) {
    const firstBoundary = Math.floor((fromIndex - 11) / 12) + 1
    const lastBoundary = Math.floor((toIndex - 11) / 12)
    return Math.max(0, lastBoundary - firstBoundary + 1)
  }
  if (toIndex < fromIndex) {
    const firstBoundary = Math.floor((toIndex - 11) / 12) + 1
    const lastBoundary = Math.floor((fromIndex - 11) / 12)
    return Math.max(0, lastBoundary - firstBoundary + 1)
  }
  return 0
}

function TimeScrollWheel({ label, options, value, onChange, formatOption = String, countBoundaryCrossings, loop = true }: {
  label: string
  options: readonly (number | string)[]
  value: number | string
  onChange: (value: number | string, crossedBoundaries: number) => void
  formatOption?: (value: number | string) => string
  countBoundaryCrossings?: (fromIndex: number, toIndex: number) => number
  loop?: boolean
}) {
  const id = useId()
  const wheelRef = useRef<HTMLDivElement>(null)
  const lastValueRef = useRef(value)
  const cycles = loop ? TIME_WHEEL_CYCLES : 1
  const centerCycle = loop ? TIME_WHEEL_CENTER_CYCLE : 0
  const startingPhysicalIndex = centerCycle * options.length + Math.max(0, options.indexOf(value))
  const activePhysicalIndexRef = useRef(startingPhysicalIndex)
  const [activePhysicalIndex, setActivePhysicalIndex] = useState(startingPhysicalIndex)
  const selectedIndex = Math.max(0, options.indexOf(value))
  const repeatedOptions = useMemo(() => Array.from({ length: cycles }, (_, cycle) => options.map((option, optionIndex) => ({ option, optionIndex, key: `${cycle}-${optionIndex}` }))).flat(), [cycles, options])

  useLayoutEffect(() => {
    const index = centerCycle * options.length + selectedIndex
    if (wheelRef.current) wheelRef.current.scrollTop = index * TIME_WHEEL_ROW_HEIGHT
    activePhysicalIndexRef.current = index
    setActivePhysicalIndex(index)
    lastValueRef.current = value
  }, [])

  useEffect(() => {
    if (lastValueRef.current === value) return
    lastValueRef.current = value
    const wheel = wheelRef.current
    const nextIndex = centerCycle * options.length + selectedIndex
    activePhysicalIndexRef.current = nextIndex
    setActivePhysicalIndex(nextIndex)
    if (wheel && Math.abs(wheel.scrollTop - nextIndex * TIME_WHEEL_ROW_HEIGHT) > TIME_WHEEL_ROW_HEIGHT / 2) wheel.scrollTop = nextIndex * TIME_WHEEL_ROW_HEIGHT
  }, [options.length, selectedIndex, value])

  function selectPhysicalIndex(index: number) {
    const nextIndex = Math.max(0, Math.min(repeatedOptions.length - 1, index))
    const entry = repeatedOptions[nextIndex]
    if (!entry) return
    const crossedBoundaries = countBoundaryCrossings?.(activePhysicalIndexRef.current, nextIndex) ?? 0
    const cycle = Math.floor(nextIndex / options.length)
    const centeredIndex = loop && (cycle <= 1 || cycle >= cycles - 2)
      ? centerCycle * options.length + entry.optionIndex
      : nextIndex
    activePhysicalIndexRef.current = centeredIndex
    setActivePhysicalIndex(centeredIndex)
    lastValueRef.current = entry.option
    onChange(entry.option, crossedBoundaries)
    if (wheelRef.current) wheelRef.current.scrollTop = centeredIndex * TIME_WHEEL_ROW_HEIGHT
  }

  function handleScroll() {
    const wheel = wheelRef.current
    if (!wheel) return
    const index = Math.max(0, Math.min(repeatedOptions.length - 1, Math.round(wheel.scrollTop / TIME_WHEEL_ROW_HEIGHT)))
    const entry = repeatedOptions[index]
    if (!entry) return
    const previousIndex = activePhysicalIndexRef.current
    const crossedBoundaries = countBoundaryCrossings?.(previousIndex, index) ?? 0
    const cycle = Math.floor(index / options.length)
    const centeredIndex = loop && (cycle <= 1 || cycle >= cycles - 2)
      ? centerCycle * options.length + entry.optionIndex
      : index
    activePhysicalIndexRef.current = centeredIndex
    setActivePhysicalIndex(centeredIndex)
    if (entry.option !== lastValueRef.current || crossedBoundaries > 0) {
      lastValueRef.current = entry.option
      onChange(entry.option, crossedBoundaries)
    }
    if (centeredIndex !== index) wheel.scrollTop = centeredIndex * TIME_WHEEL_ROW_HEIGHT
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      selectPhysicalIndex(activePhysicalIndex + (event.key === 'ArrowDown' ? 1 : -1))
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const cycle = Math.floor(activePhysicalIndex / options.length)
      selectPhysicalIndex(cycle * options.length + (event.key === 'Home' ? 0 : options.length - 1))
    }
  }

  return <div className="time-scroll-column">
    <span>{label}</span>
    <div ref={wheelRef} className="time-scroll-wheel" role="listbox" aria-label={label} aria-activedescendant={`${id}-option-${activePhysicalIndex}`} tabIndex={0} onScroll={handleScroll} onKeyDown={handleKeyDown}>
      {repeatedOptions.map(({ option, key }, index) => <div key={key} id={`${id}-option-${index}`} role="option" aria-selected={index === activePhysicalIndex} className={`time-scroll-option${index === activePhysicalIndex ? ' is-selected' : ''}`} onClick={() => selectPhysicalIndex(index)}>{formatOption(option)}</div>)}
    </div>
  </div>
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
  const hourRef = useRef(initialHour % 12 || 12)
  const [minute, setMinute] = useState(Number.isFinite(rawMinute) ? rawMinute : 0)
  const [period, setPeriod] = useState(initialHour >= 12 ? 'PM' : 'AM')

  useEffect(() => {
    if (!open) return
    const nextHour = initialHour % 12 || 12
    hourRef.current = nextHour
    setHour(nextHour)
    setMinute(Number.isFinite(rawMinute) ? rawMinute : 0)
    setPeriod(initialHour >= 12 ? 'PM' : 'AM')
  }, [open, value, initialHour, rawMinute])

  const close = (restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus())
  }
  const shownHour = String(hour).padStart(2, '0')
  const shownMinute = String(minute).padStart(2, '0')

  function changeHour(nextHour: number, crossedBoundaries = 0) {
    if (crossedBoundaries % 2 === 1) {
      setPeriod((current) => current === 'AM' ? 'PM' : 'AM')
    }
    hourRef.current = nextHour
    setHour(nextHour)
  }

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
      <div className="time-picker-controls time-scroll-controls">
        <TimeScrollWheel label="Hour" options={hourOptions} value={hour} onChange={(next, crossedBoundaries) => changeHour(Number(next), crossedBoundaries)} countBoundaryCrossings={countHourBoundaryCrossings} formatOption={(next) => String(next).padStart(2, '0')} />
        <TimeScrollWheel label="Minute" options={minuteOptions} value={minute} onChange={(next) => setMinute(Number(next))} formatOption={(next) => String(next).padStart(2, '0')} />
        <TimeScrollWheel label="Period" options={periodOptions} value={period} onChange={(next) => setPeriod(String(next) as 'AM' | 'PM')} loop={false} />
      </div>
      <div className="picker-popover-footer time-picker-footer">
        <button type="button" className="picker-secondary-action" onClick={() => close(true)}>Cancel</button>
        <button type="button" className="picker-primary-action" onClick={setNextTime}>Set time</button>
      </div>
    </PickerLayer>}
  </>
}

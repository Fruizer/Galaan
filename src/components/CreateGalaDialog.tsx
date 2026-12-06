import { useState, type FormEvent } from 'react'
import { ChevronDown, Minus, Plus, Trash2 } from 'lucide-react'
import type { Gala, NewGalaInput, VibeTag } from '../types'
import { ModalFrame } from './ModalFrame'
import { DatePickerField, TimePickerField } from './DateTimePickers'

interface CreateGalaDialogProps {
  onClose: () => void
  onCreate: (input: NewGalaInput) => void
  transition: object
  initial?: Gala
}

const vibes: VibeTag[] = ['Food Trip', 'Roadtrip', 'Tambay', 'Beach Day', 'Coffee Run', 'Birthday', 'Movie Night', 'Karaoke', 'Museum / Arts', 'Photowalk', 'Date', 'Study Session', 'Brunch', 'Hangout']
const categories: NewGalaInput['expenses'][number]['category'][] = ['food', 'stay', 'transpo', 'other']
interface ExpenseDraft { label: string; amount: string; category: NewGalaInput['expenses'][number]['category'] }

function localDateValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function toTimeInputValue(value: string) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim())
  if (!match) {
    const twentyFourHour = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value.trim())
    if (!twentyFourHour || Number(twentyFourHour[1]) > 23 || Number(twentyFourHour[2]) > 59) return ''
    return `${String(Number(twentyFourHour[1])).padStart(2, '0')}:${twentyFourHour[2]}`
  }
  let hour = Number(match[1]) % 12
  if (match[3].toUpperCase() === 'PM') hour += 12
  return `${String(hour).padStart(2, '0')}:${match[2]}`
}

function fromTimeInputValue(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  return new Date(2000, 0, 1, hour, minute).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
}

export function CreateGalaDialog({ onClose, onCreate, transition, initial }: CreateGalaDialogProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [vibe, setVibe] = useState<VibeTag>(initial?.vibe ?? 'Tambay')
  const today = localDateValue()
  const [date, setDate] = useState(initial?.date ?? today)
  const [callTime, setCallTime] = useState(toTimeInputValue(initial?.callTime ?? '6:00 PM'))
  const [startTime, setStartTime] = useState(toTimeInputValue(initial?.gcTime ?? '6:30 PM'))
  const [venue, setVenue] = useState(initial?.venue ?? '')
  const [address, setAddress] = useState(initial?.address ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')
  const [quorum, setQuorum] = useState(initial?.quorum ?? 4)
  const [expenses, setExpenses] = useState<ExpenseDraft[]>(initial?.expenses.length ? initial.expenses.map(({ label, amount, category }) => ({ label, amount: String(amount), category })) : [{ label: '', amount: '', category: 'food' }])
  const hasOptionalDetails = Boolean(initial?.notes?.trim() || initial?.expenses.some(({ label, amount }) => label.trim() || amount > 0) || (initial?.address?.trim() && initial.address.trim() !== initial.venue.trim()))
  const [showOptionalDetails, setShowOptionalDetails] = useState(hasOptionalDetails)
  const [error, setError] = useState('')

  function changeExpense(index: number, field: keyof ExpenseDraft, value: string) {
    setExpenses((current) => current.map((expense, i) => i === index ? { ...expense, [field]: value } : expense))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !date || !callTime || !startTime || !venue.trim()) {
      setError('Add a title, date, both times, and venue to get this gala on the calendar.')
      return
    }
    if (!initial && date < today) {
      setError('Choose today or a future date for this gala.')
      return
    }
    const validExpenses = expenses.filter((expense) => expense.label.trim() && Number(expense.amount) > 0).map((expense) => ({ label: expense.label.trim(), amount: Number(expense.amount), category: expense.category }))
    onCreate({ title: title.trim(), vibe, date, callTime: fromTimeInputValue(callTime), gcTime: fromTimeInputValue(startTime), venue: venue.trim(), address: address.trim() || venue.trim(), notes: notes.trim(), quorum, expenses: validExpenses })
  }

  return <ModalFrame title={initial ? 'Edit gala plan' : 'Plan a new gala'} subtitle={initial ? 'Update the details so everyone stays on the same page.' : 'Get the basics down. The barkada can take it from here.'} onClose={onClose} transition={transition} className="create-dialog">
    <form className="create-form" onSubmit={submit} noValidate>
      <div className="create-form-fields">
        <label className="field-label">What are we doing?<input autoFocus value={title} onChange={(event) => { setTitle(event.target.value); setError('') }} placeholder="e.g. Saturday seafood run" maxLength={80} /></label>
        <fieldset className="vibe-fieldset"><legend className="field-label">Pick the vibe</legend><div className="vibe-options">{vibes.map((option) => <button key={option} type="button" className={`vibe-choice${vibe === option ? ' active' : ''}`} aria-pressed={vibe === option} onClick={() => setVibe(option)}>{option}</button>)}</div></fieldset>
        <div className="form-grid two-up">
          <div className="field-label"><span>Date</span><DatePickerField value={date} minDate={!initial ? today : undefined} onChange={setDate} /></div>
          <label className="field-label">Minimum headcount<div className="quorum-stepper"><button type="button" aria-label="Decrease minimum headcount" disabled={quorum <= 2} onClick={() => setQuorum((value) => Math.max(2, value - 1))}><Minus size={14} /></button><strong>{quorum}</strong><button type="button" aria-label="Increase minimum headcount" onClick={() => setQuorum((value) => value + 1)}><Plus size={14} /></button></div></label>
        </div>
        <div className="form-grid two-up time-fields"><div className="field-label"><span>Meet-up time</span><TimePickerField label="Meet-up time" value={callTime} onChange={setCallTime} /></div><div className="field-label"><span>Start time</span><TimePickerField label="Start time" value={startTime} onChange={setStartTime} /></div><p className="time-fields-help">Meet-up time is when everyone should arrive. Start time is when the activity begins.</p></div>
        <label className="field-label">Where to?<input value={venue} onChange={(event) => setVenue(event.target.value)} placeholder="Place or venue name" maxLength={100} /></label>
        <section className={`optional-details${showOptionalDetails ? ' is-open' : ''}`}>
          <button className="optional-details-toggle" type="button" aria-expanded={showOptionalDetails} aria-controls="optional-gala-details" onClick={() => setShowOptionalDetails((open) => !open)}>
            <span><strong>{showOptionalDetails ? 'Hide extra details' : 'Add extra details'}</strong><small>Address, notes, or shared costs</small></span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>
          <div className="optional-details-fields" id="optional-gala-details" hidden={!showOptionalDetails}>
            <label className="field-label">Address for map links <span className="optional-label">Optional</span><input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street, city, or landmark" maxLength={160} /></label>
            <label className="field-label">Notes <span className="optional-label">Optional</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Bring a jacket, share a ride, ambag for snacks…" maxLength={320} rows={2} /></label>
            <div className="expense-draft-section">
              <div className="expense-draft-heading"><div><strong>Start the ambagan</strong><span>Add shared costs if you know them.</span></div><button type="button" className="add-expense-button" onClick={() => setExpenses((current) => [...current, { label: '', amount: '', category: 'food' }])}><Plus size={14} /> Add item</button></div>
              {expenses.map((expense, index) => <div className="expense-draft-row" key={`draft-${index}`}>
                <input aria-label={`Expense ${index + 1} name`} value={expense.label} onChange={(event) => changeExpense(index, 'label', event.target.value)} placeholder={index === 0 ? 'Food & drinks' : 'Expense name'} maxLength={50} />
                <select aria-label={`Expense ${index + 1} category`} value={expense.category} onChange={(event) => changeExpense(index, 'category', event.target.value)}>{categories.map((category) => <option key={category} value={category}>{category === 'stay' ? 'Stay' : category === 'food' ? 'Food' : category === 'transpo' ? 'Transpo' : 'Other'}</option>)}</select>
                <div className="expense-amount-input"><span>₱</span><input aria-label={`Expense ${index + 1} amount in pesos`} type="number" min="0" max="999999" value={expense.amount} onChange={(event) => changeExpense(index, 'amount', event.target.value)} placeholder="0" /></div>
                {expenses.length > 1 && <button className="remove-expense-button" type="button" aria-label="Remove expense" onClick={() => setExpenses((current) => current.filter((_, i) => i !== index))}><Trash2 size={14} /></button>}
              </div>)}
            </div>
          </div>
        </section>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <div className="form-bottom"><span>{initial ? 'Your RSVP and payments stay with this gala.' : <>New galas start as <strong>Drawing</strong>.</>}</span><button className="primary-button" type="submit">{initial ? 'Save changes' : 'Add to the calendar'}</button></div>
    </form>
  </ModalFrame>
}

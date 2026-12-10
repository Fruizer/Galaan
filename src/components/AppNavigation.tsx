import { CalendarDays, Navigation } from 'lucide-react'
import type { AppSection } from '../commute/integration'

export function AppNavigation({ section, onNavigate }: { section: AppSection; onNavigate: (section: AppSection) => void }) {
  return <nav className="app-sections" aria-label="Galaan sections">
    <a href="#home" aria-current={section === 'calendar' ? 'page' : undefined} onClick={(event) => { event.preventDefault(); onNavigate('calendar') }}><CalendarDays size={16} />Calendar</a>
    <a href="#commute" aria-current={section === 'commute' ? 'page' : undefined} onClick={(event) => { event.preventDefault(); onNavigate('commute') }}><Navigation size={16} />Commute<span className="app-beta-label">Beta</span></a>
  </nav>
}

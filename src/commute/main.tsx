import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CommuteBeta } from './CommuteBeta'
import '../index.css'

createRoot(document.getElementById('root')!).render(<StrictMode><CommuteBeta /></StrictMode>)

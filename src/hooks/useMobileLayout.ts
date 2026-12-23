import { useSyncExternalStore } from 'react'

const mobileQuery = '(max-width: 720px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(mobileQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

// A layout boundary, not device detection; resizing also updates the planner.
export function useMobileLayout() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(mobileQuery).matches, () => false)
}

import { useSyncExternalStore } from 'react'

const query = '(max-width: 720px)'
function subscribe(update: () => void) {
  const media = window.matchMedia(query)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

// Match the responsive layout breakpoint, rather than guessing the device type.
export function useCommuteLayout() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

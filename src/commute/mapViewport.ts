export type MapInsets = { top: number; right: number; bottom: number; left: number }

// Keep a usable map area even in a short desktop window or at browser zoom.
export function canvasPadding(width: number, height: number, requested: MapInsets): MapInsets {
  const horizontal = Math.max(0, width - Math.min(240, width * .4))
  const vertical = Math.max(0, height - Math.min(160, height * .35))
  const safe = Object.fromEntries(Object.entries(requested).map(([key, value]) => [key, Number.isFinite(value) ? Math.max(0, value) : 0])) as MapInsets
  const x = Math.min(1, horizontal / (safe.left + safe.right || 1))
  const y = Math.min(1, vertical / (safe.top + safe.bottom || 1))
  return { top: safe.top * y, bottom: safe.bottom * y, left: safe.left * x, right: safe.right * x }
}

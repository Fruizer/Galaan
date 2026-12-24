import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canvasPadding } from '../src/commute/mapViewport.ts'

test('canvas fitting reserves search, route dock and inspector space when they fit', () => {
  const overlays = { top: 210, right: 405, bottom: 330, left: 32 }
  assert.deepEqual(canvasPadding(1440, 900, overlays), overlays)
})

test('short and narrow windows retain a usable map instead of invalid fit padding', () => {
  for (const [width, height] of [[721, 440], [1000, 300], [300, 100]]) {
    const padding = canvasPadding(width, height, { top: 240, right: 410, bottom: 350, left: 32 })
    assert.ok(width - padding.left - padding.right >= Math.min(240, width * .4) - .001)
    assert.ok(height - padding.top - padding.bottom >= Math.min(160, height * .35) - .001)
    assert.ok(Object.values(padding).every((value) => Number.isFinite(value) && value >= 0))
  }
})

test('unmeasured and invalid overlay sizes cannot break map fitting', () => {
  assert.deepEqual(canvasPadding(0, 0, { top: 20, right: NaN, bottom: -50, left: Infinity }), { top: 0, right: 0, bottom: 0, left: 0 })
})

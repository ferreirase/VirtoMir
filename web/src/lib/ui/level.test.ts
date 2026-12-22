import { describe, expect, it } from 'vitest'
import { percent, place, usageTone } from './level'

describe('usage', () => {
  it('percent is bounded and survives an empty total', () => {
    expect(percent(50, 200)).toBe(25)
    expect(percent(300, 200)).toBe(100)
    expect(percent(5, 0)).toBe(0)
  })
  it('tone changes at the thresholds', () => {
    expect([74, 75, 89, 90].map((p) => usageTone(p))).toEqual(['ok', 'warn', 'warn', 'danger'])
  })
})

describe('tooltip placement', () => {
  const tip = { width: 100, height: 20 }
  it('goes above, centred', () => {
    expect(place({ top: 100, bottom: 120, left: 200, width: 40 }, tip, 800)).toEqual({ top: 74, left: 170 })
  })
  it('flips below at the top and stays inside the sides', () => {
    expect(place({ top: 0, bottom: 20, left: 0, width: 20 }, tip, 800)).toEqual({ top: 26, left: 6 })
    expect(place({ top: 100, bottom: 120, left: 780, width: 20 }, tip, 800).left).toBe(694)
  })
})

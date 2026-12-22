// The decisions behind Meter and the tooltip, free of the DOM so they can be tested.
export type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'idle'

export const percent = (value: number, max: number): number => (max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0)

/** Normal below warnAt, then warning, then critical. */
export const usageTone = (pct: number, warnAt = 75, critAt = 90): Tone => (pct >= critAt ? 'danger' : pct >= warnAt ? 'warn' : 'ok')

type Box = { top: number; bottom: number; left: number; width: number }

/** Above the anchor, centred; below when there is no room; never past the window's sides. */
export function place(anchor: Box, tip: { width: number; height: number }, viewWidth: number, gap = 6): { left: number; top: number } {
  const top = anchor.top - tip.height - gap
  const left = anchor.left + (anchor.width - tip.width) / 2
  return {
    top: top >= gap ? top : anchor.bottom + gap,
    left: Math.max(gap, Math.min(left, viewWidth - tip.width - gap)),
  }
}

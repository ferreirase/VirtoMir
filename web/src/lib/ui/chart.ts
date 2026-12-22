// What every chart shares: token values read from the DOM (the canvas cannot use var()) and the
// quiet value axis with three grid lines.
import type uPlot from 'uplot'

export const cssVar = (el: Element, name: string): string => getComputedStyle(el).getPropertyValue(name).trim()

export const axisFont = (el: Element): string => `${cssVar(el, '--fs-micro')} ${cssVar(el, '--font-mono')}`

export function valueAxis(el: Element, format: (v: number) => string, fallbackTop: number): uPlot.Axis {
  return {
    stroke: cssVar(el, '--text-3'),
    font: axisFont(el),
    size: 64,
    gap: 4,
    ticks: { show: false },
    grid: { stroke: cssVar(el, '--chart-grid'), width: 1 },
    splits: (u) => {
      const top = u.scales.y.max ?? fallbackTop
      return [0, top / 2, top]
    },
    values: (_u, splits) => splits.map((v) => (v === 0 ? '0' : format(v))),
  }
}

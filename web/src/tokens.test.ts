import { describe, expect, it } from 'vitest'

const files = import.meta.glob(['./**/*.{svelte,css}'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const tokens = files['./tokens.css']

/** Declarations of the block that starts at `selector {` (no nested braces in tokens.css). */
function block(selector: string): Record<string, string> {
  const start = tokens.indexOf(selector + ' {')
  const body = tokens.slice(start, tokens.indexOf('\n}', start))
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]))
}

const rgba = (v: string): number[] =>
  v.startsWith('#')
    ? [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(1)
    : v.match(/[\d.]+/g)!.map(Number)
const over = ([r, g, b, a]: number[], under: number[]) => [r, g, b].map((c, i) => c * a + under[i] * (1 - a)).concat(1)
const luminance = (c: number[]) => {
  const [r, g, b] = c.slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

const themes = {
  dark: block(":root[data-theme='dark']"),
  light: block(":root[data-theme='light']"),
}
const STATUS = ['ok', 'warn', 'danger', 'info', 'idle']

describe.each(Object.entries(themes))('%s theme', (_, t) => {
  const c = (name: string) => rgba(t['--' + name])
  const surfaces = ['bg', 'bg-elev', 'surface', 'surface-2', 'surface-hover']
  const pairs: [string, number[], number[]][] = [
    ...['text', 'text-2', 'text-3', 'accent', ...STATUS].flatMap((fg) =>
      surfaces.map((bg): [string, number[], number[]] => [`${fg} on ${bg}`, c(fg), c(bg)]),
    ),
    ...STATUS.map((s): [string, number[], number[]] => [`${s} on ${s}-soft`, c(s), over(c(s + '-soft'), c('surface'))]),
    ...STATUS.map((s): [string, number[], number[]] => [`on-status on ${s}`, c('on-status'), c(s)]),
    ['primary-text on primary', c('primary-text'), c('primary')],
    ['accent-contrast on accent', c('accent-contrast'), c('accent')],
  ]

  it('text reaches WCAG AA (4.5:1)', () => {
    expect(pairs.filter(([, fg, bg]) => ratio(fg, bg) < 4.5).map(([n, fg, bg]) => `${n}: ${ratio(fg, bg).toFixed(2)}`)).toEqual([])
  })

  it('chart series reach 3:1 on cards', () => {
    const low = [1, 2, 3, 4, 5, 6, 7, 8].filter((i) => ratio(c(`chart-${i}`), c('surface')) < 3)
    expect(low).toEqual([])
  })
})

describe('terminal', () => {
  const root = block(':root')
  it('text and ANSI colours are readable', () => {
    const low = Object.keys(root)
      .filter((k) => k.startsWith('--term-') && !['--term-bg', '--term-selection', '--term-black'].includes(k))
      .filter((k) => ratio(rgba(root[k]), rgba(root['--term-bg'])) < 4.5)
    expect(low).toEqual([])
  })
})

describe('usage', () => {
  it('every var() used in the UI is defined somewhere', () => {
    const all = Object.values(files).join('\n')
    // Defined in CSS, as style:--x={…}, style:--x="…" or style="--x: …".
    const defined = new Set([...all.matchAll(/(--[\w-]+)\s*(?::|=[{"])/g)].map((m) => m[1]))
    const used = [...all.matchAll(/var\((--[\w-]+)\s*\)/g)].map((m) => m[1])
    expect([...new Set(used)].filter((v) => !defined.has(v))).toEqual([])
  })
})

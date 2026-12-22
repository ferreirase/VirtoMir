<script lang="ts">
  import { t } from '../i18n.svelte'
  // Live two-series throughput chart (e.g. read/write, receive/send) over the last minute.
  // Auto-scales, but never below `floor`, so idle noise does not look like a spike.
  import uPlot from 'uplot'
  import 'uplot/dist/uPlot.min.css'
  import { untrack } from 'svelte'
  import { XS } from '../live.svelte'
  import { theme } from '../theme.svelte'
  import { formatBps } from '../format'
  import { cssVar, valueAxis } from '../ui/chart'

  interface Series {
    label: string
    data: (number | null)[]
    /** CSS custom property, e.g. "--accent". */
    color: string
  }
  interface Props {
    title: string
    a: Series
    b: Series
    /** Change to redraw (data is mutated in place). */
    tick: number
    height?: number
    /** Minimum top of the y scale, bytes/s. */
    floor?: number
    /** Shown instead of the chart when there is no data at all. */
    empty?: string
  }
  let { title, a, b, tick, height = 120, floor = 64 * 1024, empty }: Props = $props()

  let el: HTMLDivElement
  let plot: uPlot | undefined

  const last = (d: (number | null)[]) => {
    for (let i = d.length - 1; i >= 0; i--) if (d[i] !== null) return d[i] as number
    return null
  }
  let aNow = $derived((void tick, last(a.data)))
  let bNow = $derived((void tick, last(b.data)))
  let hasData = $derived(aNow !== null || bNow !== null)

  $effect(() => {
    void theme.resolved
    if (!el) return
    const [ca, cb] = [cssVar(el, a.color), cssVar(el, b.color)]
    const opts: uPlot.Options = {
      width: el.clientWidth || 300,
      height,
      padding: [8, 4, 6, 0],
      legend: { show: false },
      cursor: { show: false },
      select: { show: false, left: 0, top: 0, width: 0, height: 0 },
      scales: {
        x: { time: false },
        y: { range: (_u, _min, max) => [0, Math.max(max * 1.15, floor)] },
      },
      axes: [
        { show: false },
        valueAxis(el, formatBps, floor),
      ],
      series: [
        {},
        { stroke: ca, width: 1.5, points: { show: false }, fill: ca + '22' },
        { stroke: cb, width: 1.5, points: { show: false }, dash: [4, 3] },
      ],
    }
    plot = new uPlot(opts, untrack(() => [XS, a.data, b.data]) as uPlot.AlignedData, el)
    const ro = new ResizeObserver(() => plot?.setSize({ width: el.clientWidth, height }))
    ro.observe(el)
    return () => {
      ro.disconnect()
      plot?.destroy()
      plot = undefined
    }
  })

  $effect(() => {
    void tick
    plot?.setData([XS, a.data, b.data] as uPlot.AlignedData)
  })
</script>

<div class="io">
  <header class="chart-head">
    <span class="chart-title">{title}</span>
    <span class="chart-legend">
      <span class="chart-key" style:--c="var({a.color})"><i></i>{a.label} <b>{aNow === null ? '—' : formatBps(aNow)}</b></span>
      <span class="chart-key dashed" style:--c="var({b.color})"><i></i>{b.label} <b>{bNow === null ? '—' : formatBps(bNow)}</b></span>
    </span>
  </header>
  <div class="wrap">
    <div class="plot" bind:this={el} style:height="{height}px" aria-hidden="true"></div>
    {#if !hasData}<div class="empty">{empty ?? t('No data yet')}</div>{/if}
  </div>
</div>

<style>
  .io {
    min-width: 0;
  }
  /* Room for the longest figure, so a changing rate does not move the legend. */
  b {
    min-width: 10ch;
  }
  .plot {
    width: 100%;
    overflow: hidden;
  }
  .wrap {
    position: relative;
  }
  .empty {
    position: absolute;
    inset: 0 0 0 64px;
    display: grid;
    place-items: center;
    border: var(--border-w) dashed var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--text-3);
    font-size: var(--fs-label);
  }
</style>

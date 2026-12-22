<script lang="ts">
  import { percent, usageTone } from './level'

  interface Props {
    value: number
    max?: number
    label: string
    /** What the figure says, e.g. "118 of 256 GiB"; the percentage when left out. */
    text?: string
    warnAt?: number
    critAt?: number
    /** The bar alone; label still names it and the caller prints the figure. */
    compact?: boolean
  }
  let { value, max = 100, label, text, warnAt, critAt, compact = false }: Props = $props()

  let pct = $derived(percent(value, max))
  let shown = $derived(text ?? `${Math.round(pct)}%`)
</script>

<div class="meter" class:compact>
  {#if !compact}<div class="head"><span>{label}</span><span class="figure">{shown}</span></div>{/if}
  <div class="track" role="meter" aria-label={label} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(pct)} aria-valuetext={shown}>
    <div class={['fill', usageTone(pct, warnAt, critAt)]} style:width="{pct}%"></div>
  </div>
</div>

<style>
  .meter {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }
  .compact {
    display: inline-flex;
    width: var(--space-8);
    vertical-align: middle;
  }
  .compact .track {
    width: 100%;
  }
  .head {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    color: var(--text-2);
    font-size: var(--fs-label);
  }
  .figure {
    color: var(--text);
    font-family: var(--font-mono);
    white-space: nowrap;
  }
  .track {
    height: 6px;
    overflow: hidden;
    border-radius: var(--radius-pill);
    background: var(--surface-selected);
  }
  .fill {
    height: 100%;
    background: var(--ok);
    transition: width var(--dur) var(--ease-out);
  }
  .warn {
    background: var(--warn);
  }
  .danger {
    background: var(--danger);
  }
</style>

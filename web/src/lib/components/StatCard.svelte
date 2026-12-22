<script lang="ts">
  import type { Component } from 'svelte'
  import type { Snippet } from 'svelte'
  import type { Tone } from '../ui/level'

  interface Props {
    label: string
    icon: Component<{ size?: number; strokeWidth?: number }>
    /** Main figure, e.g. "42". */
    value: string
    unit?: string
    sub?: string
    /** Change or short state beside the label, e.g. "+4%". */
    trend?: { text: string; tone?: Tone }
    loading?: boolean
    chart?: Snippet
  }
  let { label, icon: Icon, value, unit, sub, trend, loading = false, chart }: Props = $props()
</script>

<article class="ui-panel card" class:loading>
  <header>
    <span class="icon"><Icon size={15} strokeWidth={2} /></span>
    <span class="label">{label}</span>
    {#if trend}<span class="trend {trend.tone ?? 'idle'}">{trend.text}</span>{/if}
  </header>
  {#if loading}
    <div class="sk sk-value"></div>
    <div class="sk sk-sub"></div>
  {:else}
    <!-- Addresses and other long figures step down a size instead of breaking mid-number. -->
    <div class="value" class:long={value.length > 9}>
      {value}{#if unit}<span class="unit">{unit}</span>{/if}
    </div>
    {#if sub}<div class="sub">{sub}</div>{/if}
  {/if}
  {#if chart}<div class="chart">{@render chart()}</div>{/if}
</article>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
    min-height: 144px;
    padding: var(--space-4) var(--card-pad) 0;
    overflow: hidden;
  }
  header {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--text-2);
    font-size: var(--fs-label);
    font-weight: var(--fw-medium);
  }
  .icon {
    display: grid;
    place-items: center;
    color: var(--text-3);
  }
  .label {
    flex: 1;
  }
  .trend {
    padding: 0 var(--space-2);
    border-radius: var(--radius-pill);
    background: var(--idle-soft);
    color: var(--idle);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }
  .trend.ok {
    background: var(--ok-soft);
    color: var(--ok);
  }
  .trend.warn {
    background: var(--warn-soft);
    color: var(--warn);
  }
  .trend.danger {
    background: var(--danger-soft);
    color: var(--danger);
  }
  .trend.info {
    background: var(--info-soft);
    color: var(--info);
  }
  .value {
    font-family: var(--font-mono);
    font-size: var(--fs-kpi);
    font-weight: var(--fw-medium);
    font-variant-numeric: tabular-nums;
    letter-spacing: var(--ls-tight);
    line-height: var(--lh-tight);
    overflow-wrap: anywhere;
  }
  .value.long {
    font-size: var(--fs-section);
  }
  .unit {
    margin-left: var(--space-1);
    color: var(--text-2);
    font-family: var(--font-sans);
    font-size: var(--fs-body);
    font-weight: var(--fw-regular);
    letter-spacing: var(--ls-normal);
  }
  .sub {
    padding-bottom: var(--space-3);
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .chart {
    margin: auto calc(-1 * var(--card-pad)) 0;
  }
  .sk {
    border-radius: var(--radius-xs);
    background: var(--skeleton);
    animation: shimmer 1.2s ease-in-out infinite;
  }
  .sk-value {
    width: 90px;
    height: var(--space-7);
  }
  .sk-sub {
    width: 140px;
    height: var(--space-3);
    margin-top: var(--space-2);
  }
  @keyframes shimmer {
    50% {
      opacity: 0.45;
    }
  }
</style>

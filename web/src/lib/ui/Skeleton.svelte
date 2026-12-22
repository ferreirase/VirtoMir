<script lang="ts">
  // Placeholder shaped like what is coming, so the page does not jump when it arrives.
  import { t } from '../i18n.svelte'

  interface Props {
    /** rows: a list or table; page: KPI cards over a list; chart: fills the plot's box. */
    shape?: 'rows' | 'page' | 'chart'
    rows?: number
  }
  let { shape = 'rows', rows = 3 }: Props = $props()
</script>

<div class={['skel', shape]} role="status">
  <span class="sr">{t('Loading…')}</span>
  {#if shape === 'page'}
    <div class="kpis" aria-hidden="true"><i></i><i></i><i></i></div>
  {/if}
  {#if shape !== 'chart'}
    <div class="list" aria-hidden="true">
      {#each { length: shape === 'page' ? 5 : rows }, i (i)}<i></i>{/each}
    </div>
  {:else}
    <i aria-hidden="true"></i>
  {/if}
</div>

<style>
  .skel {
    display: grid;
    gap: var(--grid-gap);
    width: 100%;
    animation: pulse 1.4s ease-in-out infinite;
  }
  .chart {
    height: 100%;
  }
  .kpis {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: var(--grid-gap);
  }
  .list {
    display: grid;
    gap: var(--space-2);
  }
  i {
    display: block;
    border-radius: var(--radius-sm);
    background: var(--skeleton);
  }
  .list i {
    height: var(--row-h);
  }
  .kpis i {
    height: 112px;
    border-radius: var(--radius);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  @keyframes pulse {
    50% {
      opacity: 0.55;
    }
  }
</style>

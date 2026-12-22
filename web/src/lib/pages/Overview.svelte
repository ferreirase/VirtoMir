<script lang="ts">
  import { t } from '../i18n.svelte'
  import { session } from '../session.svelte'
  import Cpu from '@lucide/svelte/icons/cpu'
  import MemoryStick from '@lucide/svelte/icons/memory-stick'
  import Boxes from '@lucide/svelte/icons/boxes'
  import { isActive, live } from '../live.svelte'
  import { formatKiB, formatMHz, formatPercent, plural } from '../format'
  import StatCard from '../components/StatCard.svelte'
  import Sparkline from '../components/Sparkline.svelte'
  import IOChart from '../components/IOChart.svelte'
  import HistoryChart from '../components/HistoryChart.svelte'
  import RangeTabs, { type Range } from '../components/RangeTabs.svelte'
  import type { HistoryRange } from '../api'
  import Plus from '@lucide/svelte/icons/plus'
  import { router } from '../router.svelte'
  import HostChassisCard from '../components/HostChassisCard.svelte'
  import NoisyNeighborsPanel from '../components/NoisyNeighborsPanel.svelte'
  import CapacitySimulator from '../components/CapacitySimulator.svelte'
  import DrsRecommendationDeck from '../components/DrsRecommendationDeck.svelte'
  import RecentActivity from '../components/RecentActivity.svelte'
  import { cluster } from '../cluster.svelte'
  import Card from '../ui/Card.svelte'
  import { tooltip } from '../ui/tooltip'

  let histRange = $state<Range>('24h')
  let snap = $derived(live.snapshot)
  let host = $derived(live.host)
  let loading = $derived(!snap || !snap.connected || !host)

  let memUsed = $derived(snap?.host.memUsedKiB ?? 0)
  let memTotal = $derived(snap?.host.memTotalKiB ?? 0)
  let memPct = $derived(memTotal ? (memUsed / memTotal) * 100 : 0)

  let domains = $derived(snap?.domains ?? [])
  let running = $derived(domains.filter((d) => isActive(d.state)))
  let paused = $derived(domains.filter((d) => d.state === 'paused').length)
  let vcpusInUse = $derived(running.reduce((n, d) => n + d.vcpus, 0))
  let memAllocated = $derived(running.reduce((n, d) => n + d.memoryKiB, 0))

  let topology = $derived(
    host
      ? `${plural(host.cpus, 'thread')} · ${plural(host.sockets, 'socket')} × ${plural(host.coresPerSocket, 'core')} · ${formatMHz(host.cpuMHz)}`
      : '',
  )
</script>

<svelte:head><title>{host?.hostname && host.hostname !== 'homelab' ? t('{host} · homelab', { host: host.hostname }) : 'homelab'}</title></svelte:head>

<header class="page-head">
  <div>
    <h1>{host?.hostname ?? 'Overview'}</h1>
    {#if host}
      <div class="chips">
        <span class="chip mono" title={t('Hypervisor')}>{host.hypervisor} {host.hypervisorVersion}</span>
        <span class="chip mono" title={t('libvirt')}>libvirt {host.libvirtVersion}</span>
        <span class="chip mono" title={t('CPU architecture')}>{host.cpuModel}</span>
        {#if host.numaNodes > 1}<span class="chip mono">{plural(host.numaNodes, 'NUMA node')}</span>{/if}
      </div>
    {/if}
  </div>
  <div class="head-right">
    {#if live.streamOpen && snap?.connected}
      <span class="live" title={t('Updated every second')}><span class="live-dot"></span>{t('Live')}</span>
    {/if}
  </div>
</header>

<!-- Wide screens: host and history on the left, what moves (busy machines, changes, DRS) on the right. -->
<div class="ov">
<div class="ov-main">
<HostChassisCard hostname={host?.hostname ?? ''} />

<section class="stats grid-kpi">
  <StatCard label={t('Host CPU')} icon={Cpu} value={formatPercent(snap?.host.cpuPercent ?? 0)} unit="%" sub={topology} {loading}>
    {#snippet chart()}<Sparkline data={live.hostCpu} tick={live.tick} height={72} />{/snippet}
  </StatCard>

  <StatCard
    label={t('Host memory')}
    icon={MemoryStick}
    value={formatKiB(memUsed).split(' ')[0]}
    unit={t('{unit} of {total}', { unit: formatKiB(memUsed).split(' ')[1], total: formatKiB(memTotal) })}
    sub={t('{memPct} % in use · {memAllocated} assigned to running machines', { memPct: formatPercent(memPct), memAllocated: formatKiB(memAllocated) })}
    {loading}
  >
    {#snippet chart()}<Sparkline data={live.hostMem} tick={live.tick} height={72} color="--chart-4" />{/snippet}
  </StatCard>

  <StatCard
    label={t('Machines')}
    icon={Boxes}
    value={String(running.length)}
    unit={t('of {length} running', { length: domains.length })}
    sub={t('{vcpus} in use', { vcpus: plural(vcpusInUse, 'vCPU') }) + (paused ? t(' · {paused} paused', { paused }) : '')}
    loading={!snap}
  >
    {#snippet chart()}
      <div class="fleet" aria-hidden="true">
        {#each domains as d (d.uuid)}
          <span
            class="cell"
            class:on={isActive(d.state)}
            class:paused={d.state === 'paused'}
            class:crashed={d.state === 'crashed'}
            use:tooltip={`${d.name}: ${d.state}`}
          ></span>
        {/each}
      </div>
    {/snippet}
  </StatCard>
</section>

{#if snap?.host.io || live.hostIO.diskRead.some((v) => v !== null)}
  <section class="grid-dash hostio">
    <div class="ui-panel chart-card col-6">
    <IOChart
      title={t('Host disks')}
      a={{ label: t('Read'), data: live.hostIO.diskRead, color: '--chart-2' }}
      b={{ label: t('Write'), data: live.hostIO.diskWrite, color: '--chart-4' }}
      tick={live.tick}
      height={90}
      floor={1024 * 1024}
    />
    </div>
    <div class="ui-panel chart-card col-6">
    <IOChart
      title={t('Host network')}
      a={{ label: t('Receive'), data: live.hostIO.netRx, color: '--chart-2' }}
      b={{ label: t('Send'), data: live.hostIO.netTx, color: '--chart-4' }}
      tick={live.tick}
      height={90}
      floor={128 * 1024}
    />
    </div>
  </section>
{/if}

<Card title={t('Host history')} class="history">
  {#snippet actions()}<RangeTabs bind:value={histRange} live={false} />{/snippet}
  <div class="h-grid">
    <div class="ui-panel h-card">
    <HistoryChart
      title={t('CPU and memory')}
      unit="percent"
      range={histRange as HistoryRange}
      lines={[
        { key: 'host.cpu', label: t('CPU'), color: '--chart-2' },
        { key: 'host.mem', label: t('Memory'), color: '--chart-4', dashed: true },
      ]}
    />
    </div>
    <div class="ui-panel h-card">
    <HistoryChart
      title={t('Disks')}
      unit="bps"
      range={histRange as HistoryRange}
      lines={[
        { key: 'host.disk.read', label: t('Read'), color: '--chart-2' },
        { key: 'host.disk.write', label: t('Write'), color: '--chart-4', dashed: true },
      ]}
    />
    </div>
    <div class="ui-panel h-card">
    <HistoryChart
      title={t('Network')}
      unit="bps"
      range={histRange as HistoryRange}
      lines={[
        { key: 'host.net.rx', label: t('Receive'), color: '--chart-2' },
        { key: 'host.net.tx', label: t('Send'), color: '--chart-4', dashed: true },
      ]}
    />
    </div>
  </div>
</Card>
</div>

<aside class="ov-side">
  <NoisyNeighborsPanel />
  <RecentActivity />
  {#if cluster.clustered}<CapacitySimulator />{/if}
  {#if cluster.clustered}<DrsRecommendationDeck />{/if}
</aside>
</div>

<style>
  .ov {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--grid-gap);
  }
  .ov-main,
  .ov-side {
    min-width: 0;
  }
  .ov-side {
    display: flex;
    flex-direction: column;
    gap: var(--grid-gap);
  }
  @media (min-width: 1700px) {
    .ov {
      grid-template-columns: minmax(0, 1.7fr) minmax(400px, 1fr);
    }
    .ov-side {
      position: sticky;
      top: calc(var(--topbar-h) + var(--space-4));
    }
  }
  .stats,
  .hostio {
    margin-bottom: var(--grid-gap);
  }
  .chart-card {
    padding: var(--space-4) var(--card-pad);
  }
  .h-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
    gap: var(--grid-gap);
  }
  .h-card {
    min-width: 0;
    padding: var(--space-4);
    background: var(--surface-raised);
    box-shadow: var(--shadow);
  }
  /* The host cards and each history chart come forward under the pointer, then settle back. */
  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    .ov-main :global(.ui-panel:not(.history)) {
      transition:
        transform 240ms var(--ease-out),
        box-shadow 240ms var(--ease-out);
    }
    .ov-main :global(.ui-panel:not(.history):hover) {
      position: relative;
      z-index: var(--z-base);
      transform: translateY(-3px) scale(1.008);
      box-shadow: var(--shadow-pop);
    }
  }
  .fleet {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    padding: 0 var(--card-pad) var(--space-4);
  }
  .cell {
    width: var(--space-3);
    height: var(--space-3);
    border: var(--border-w) solid var(--border-strong);
    border-radius: var(--radius-xs);
    background: var(--surface-2);
    transition: background var(--dur);
  }
  .cell.on {
    border-color: transparent;
    background: var(--ok);
  }
  .cell.paused {
    border-color: transparent;
    background: var(--warn);
  }
  .cell.crashed {
    border-color: transparent;
    background: var(--danger);
  }
</style>

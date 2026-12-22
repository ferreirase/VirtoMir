<script lang="ts">
  import { t } from '../i18n.svelte'
  // Live performance of one machine: disk and network throughput (1 min), per-vCPU load
  // and per-device rates. Data comes from the 1 s snapshot stream.
  import Card from '../ui/Card.svelte'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import type { Device, Domain } from '../api'
  import { isActive, live } from '../live.svelte'
  import { formatBps, formatKiB, formatPercent, formatRate } from '../format'
  import IOChart from './IOChart.svelte'
  import HistoryChart from './HistoryChart.svelte'
  import RangeTabs, { type Range } from './RangeTabs.svelte'

  let { d, devices }: { d: Domain; devices: Device[] } = $props()

  let active = $derived(isActive(d.state))
  let range = $state<Range>('live')
  const vm = (m: string) => `vm.${d.uuid}.${m}`
  let io = $derived(live.domainIO(d.uuid))

  // Friendly names: "vda" → "Disk vda", "vnet2" → the adapter that uses it.
  function diskTitle(name: string) {
    return devices.find((x) => (x.kind === 'disk' || x.kind === 'cdrom') && x.title.endsWith(' ' + name))?.title ?? name
  }
  function netTitle(name: string) {
    const nic = devices.find((x) => x.kind === 'interface' && x.props.some((p) => p.tech === 'target@dev' && p.value === name))
    return nic ? `${nic.title} · ${nic.summary ?? name}` : name
  }

  const latency = (ms?: number) => (ms === undefined ? '—' : ms < 1 ? `${ms.toFixed(2)} ms` : `${ms.toFixed(1)} ms`)
</script>

<Card title={t('Performance')} subtitle={range === 'live' && active ? t('updated every second') : ''} class="perf">
  {#snippet actions()}<RangeTabs bind:value={range} />{/snippet}

  {#if range !== 'live'}
    <div class="charts">
      <div class="full">
      <HistoryChart
        title={t('CPU and memory')}
        unit="percent"
        {range}
        lines={[
          { key: vm('cpu'), label: t('CPU'), color: '--chart-2' },
          { key: vm('mem'), label: t('Guest memory'), color: '--chart-4', dashed: true },
        ]}
      />
      </div>
      <HistoryChart
        title={t('Disk')}
        unit="bps"
        {range}
        lines={[
          { key: vm('disk.read'), label: t('Read'), color: '--chart-2' },
          { key: vm('disk.write'), label: t('Write'), color: '--chart-4', dashed: true },
        ]}
      />
      <HistoryChart
        title={t('Network')}
        unit="bps"
        {range}
        lines={[
          { key: vm('net.rx'), label: t('Receive'), color: '--chart-2' },
          { key: vm('net.tx'), label: t('Send'), color: '--chart-4', dashed: true },
        ]}
      />
    </div>
  {:else if !active}
    <p class="off">{t('Live data appears while the machine is running. Pick a range above to see its history.')}</p>
  {:else}
    <div class="charts">
      <IOChart
        title={t('Disk')}
        a={{ label: t('Read'), data: io.diskRead, color: '--chart-2' }}
        b={{ label: t('Write'), data: io.diskWrite, color: '--chart-4' }}
        tick={live.tick}
        empty={d.disks === undefined ? t('Collecting…') : t('No disks')}
      />
      <IOChart
        title={t('Network')}
        a={{ label: t('Receive'), data: io.netRx, color: '--chart-2' }}
        b={{ label: t('Send'), data: io.netTx, color: '--chart-4' }}
        tick={live.tick}
        empty={d.nets === undefined ? t('Collecting…') : t('No network adapters')}
      />
    </div>

    {#if d.vcpuPercent?.length}
      <div class="block">
        <h3>{t('Per vCPU')}</h3>
        <div class="vcpus">
          {#each d.vcpuPercent as p, i (i)}
            <div class="vcpu" title={t('vCPU {i}: {p} %', { i: i, p: formatPercent(p) })}>
              <div class="bar"><span style:height="{Math.max(p, 1.5)}%" class:hot={p >= 90}></span></div>
              <span class="pct mono">{Math.round(p)}</span>
              <span class="idx mono">{i}</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    {#if d.disks?.length || d.nets?.length}
      <div class="block">
        <h3>{t('Devices')}</h3>
        <div class="table" role="table" aria-label={t('Per-device rates')}>
          {#each d.disks ?? [] as x (x.name)}
            <div class="row" role="row">
              <span class="dev" role="cell">{diskTitle(x.name)}</span>
              <span class="cell" role="cell">
                <small>{t('read')}</small><b class="mono">{formatBps(x.readBps)}</b>
                <small class="mono">
                  {formatRate(x.readIops)} IOPS ·
                  {#if (x.readLatencyMs ?? 0) >= 50}
                    <StatusBadge tone="danger" dot={false} title={t('Critical read latency: >50ms')}>{latency(x.readLatencyMs)}</StatusBadge>
                  {:else if (x.readLatencyMs ?? 0) >= 20}
                    <StatusBadge tone="warn" dot={false} title={t('High read latency: >20ms')}>{latency(x.readLatencyMs)}</StatusBadge>
                  {:else}
                    {latency(x.readLatencyMs)}
                  {/if}
                </small>
              </span>
              <span class="cell" role="cell">
                <small>{t('write')}</small><b class="mono">{formatBps(x.writeBps)}</b>
                <small class="mono">
                  {formatRate(x.writeIops)} IOPS ·
                  {#if (x.writeLatencyMs ?? 0) >= 50}
                    <StatusBadge tone="danger" dot={false} title={t('Critical write latency: >50ms')}>{latency(x.writeLatencyMs)}</StatusBadge>
                  {:else if (x.writeLatencyMs ?? 0) >= 20}
                    <StatusBadge tone="warn" dot={false} title={t('High write latency: >20ms')}>{latency(x.writeLatencyMs)}</StatusBadge>
                  {:else}
                    {latency(x.writeLatencyMs)}
                  {/if}
                </small>
              </span>
            </div>
          {/each}
          {#each d.nets ?? [] as x (x.name)}
            <div class="row" role="row">
              <span class="dev" role="cell">{netTitle(x.name)}</span>
              <span class="cell" role="cell">
                <small>{t('receive')}</small><b class="mono">{formatBps(x.rxBps)}</b>
                <small class="mono">{formatRate(x.rxPps)} pkt/s</small>
              </span>
              <span class="cell" role="cell">
                <small>{t('send')}</small><b class="mono">{formatBps(x.txBps)}</b>
                <small class="mono">
                  {formatRate(x.txPps)} pkt/s
                  {#if x.problemsPs}<span class="bad" title={t('Dropped or errored packets per second')}>· {formatRate(x.problemsPs)} dropped/s</span>{/if}
                </small>
              </span>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    {#if d.hostRssKiB || d.guestMemTotalKiB}
      <div class="mem-note">
        {#if d.guestMemTotalKiB}
          {t('Guest reports')} <b>{formatKiB(d.guestMemUsedKiB ?? 0)}</b> in use of {formatKiB(d.guestMemTotalKiB)}.
        {/if}
        {#if d.hostRssKiB}
          {t('The VM process uses')} <b>{formatKiB(d.hostRssKiB)}</b> {t('of host memory.')}
        {/if}
      </div>
    {/if}
  {/if}
</Card>

<style>
  :global(.card.perf) {
    margin-bottom: var(--grid-gap);
  }
  .full {
    grid-column: 1 / -1;
  }
  .off {
    margin: 0;
    color: var(--text-3);
    font-size: var(--fs-small);
  }
  .charts {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(360px, 100%), 1fr));
    gap: var(--space-6);
  }
  .block {
    margin-top: var(--space-4);
    padding-top: var(--space-4);
    border-top: var(--border-w) solid var(--border-subtle);
  }
  h3 {
    margin: 0 0 var(--space-3);
    color: var(--text-2);
    font-size: var(--fs-label);
    font-weight: var(--fw-semibold);
  }
  .vcpus {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .vcpu {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    width: 34px;
  }
  .bar {
    position: relative;
    width: 14px;
    height: 56px;
    overflow: hidden;
    border-radius: var(--radius-xs);
    background: var(--surface-2);
  }
  .bar span {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    background: var(--chart-2);
    transition: height var(--dur) var(--ease-out);
  }
  .bar span.hot {
    background: var(--warn);
  }
  .pct,
  .idx {
    font-size: var(--fs-micro);
  }
  .idx {
    color: var(--text-3);
  }
  .table {
    display: grid;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(160px, 1.2fr) 1fr 1fr;
    align-items: center;
    gap: var(--space-4);
    padding: var(--space-2) 0;
    border-top: var(--border-w) solid var(--border-subtle);
  }
  .row:first-child {
    border-top: 0;
  }
  .dev {
    overflow: hidden;
    font-size: var(--fs-small);
    font-weight: var(--fw-medium);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .cell {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: baseline;
    column-gap: var(--space-2);
  }
  .cell small {
    color: var(--text-3);
    font-size: var(--fs-micro);
  }
  .cell small:last-child {
    grid-column: 1 / -1;
  }
  .cell b {
    font-size: var(--fs-small);
    font-weight: var(--fw-medium);
  }
  .bad {
    color: var(--danger);
  }
  .mem-note {
    margin-top: var(--space-4);
    padding-top: var(--space-3);
    border-top: var(--border-w) solid var(--border-subtle);
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .mem-note b {
    color: var(--text);
    font-weight: var(--fw-medium);
  }
  @media (max-width: 600px) {
    .row {
      grid-template-columns: 1fr 1fr;
    }
    .dev {
      grid-column: 1 / -1;
    }
  }
</style>

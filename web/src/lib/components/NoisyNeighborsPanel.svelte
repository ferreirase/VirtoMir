<script lang="ts">
  import { t } from '../i18n.svelte'
  // Who is using this host right now: the machines with the most CPU, disk and network load,
  // from the live samples. When the host itself is busy, these are the ones to move.
  import Card from '../ui/Card.svelte'
  import Meter from '../ui/Meter.svelte'
  import { tooltip } from '../ui/tooltip'
  import { live } from '../live.svelte'
  import { machineHref, router } from '../router.svelte'
  import { formatBps } from '../format'

  type Row = { uuid: string; name: string; cpu: number; disk: number; iops: number; lat: number; net: number; drops: number }

  let rows = $derived.by((): Row[] => {
    void live.tick
    const cpus = live.host?.cpus || 1
    return (live.snapshot?.domains ?? [])
      .filter((d) => d.state === 'running')
      .map((d) => {
        const disks = d.disks ?? []
        const nets = d.nets ?? []
        return {
          uuid: d.uuid,
          name: d.name,
          // Share of the whole host's CPU, not of the machine's own vCPUs.
          cpu: (d.cpuPercent * d.vcpus) / cpus,
          disk: disks.reduce((n, x) => n + x.readBps + x.writeBps, 0),
          iops: disks.reduce((n, x) => n + x.readIops + x.writeIops, 0),
          lat: Math.max(0, ...disks.map((x) => Math.max(x.readLatencyMs ?? 0, x.writeLatencyMs ?? 0))),
          net: nets.reduce((n, x) => n + x.rxBps + x.txBps, 0),
          drops: nets.reduce((n, x) => n + (x.problemsPs ?? 0), 0),
        }
      })
  })
  let hostCpu = $derived(live.snapshot?.host.cpuPercent ?? 0)
  let top = $derived([...rows].sort((a, b) => b.cpu - a.cpu || b.disk - a.disk || b.net - a.net).slice(0, 6))
  let busy = $derived(hostCpu >= 80)
</script>

{#if rows.length}
  <Card
    title={t('Busiest machines right now')}
    subtitle={t('host CPU {v} %{v2}', { v: hostCpu.toFixed(0), v2: busy ? ' — busy: consider moving one of these' : '' })}
    flush
  >
    <table class="ui-table">
      <thead><tr><th>{t('Machine')}</th><th>{t('Share of host CPU')}</th><th class="num">{t('Disk')}</th><th class="num">{t('IOPS')}</th><th class="num">{t('Worst latency')}</th><th class="num">{t('Network')}</th></tr></thead>
      <tbody>
        {#each top as r (r.uuid)}
          <tr>
            <td><a class="truncate" href={machineHref(r.uuid)} onclick={router.link} use:tooltip={r.name}>{r.name}</a></td>
            <td class="mono share"><Meter compact label={t('Share of host CPU')} value={r.cpu} /> <span>{r.cpu.toFixed(1)} %</span></td>
            <td class="mono num">{formatBps(r.disk)}</td>
            <td class="mono num">{r.iops.toFixed(0)}</td>
            <td class="mono num" class:warn={r.lat >= 20}>{r.lat ? `${r.lat.toFixed(1)} ms` : '—'}</td>
            <td class="mono num">{formatBps(r.net)}{#if r.drops >= 1}<span class="warn"> · {t('{n} drops/s', { n: r.drops.toFixed(0) })}</span>{/if}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </Card>
{/if}

<style>
  .share {
    white-space: nowrap;
  }
  .share span {
    display: inline-block;
    min-width: 7ch;
    text-align: right;
  }
  .warn {
    color: var(--warn);
  }
</style>

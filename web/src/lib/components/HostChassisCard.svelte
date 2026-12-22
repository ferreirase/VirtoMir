<script lang="ts">
  import { i18n, t } from '../i18n.svelte'
  // The machine VirtoMir runs on, as its firmware and sensors report it (DMI, hwmon). Only
  // what the host reports is shown: no sensors, no sensor rows.
  import Server from '@lucide/svelte/icons/server'
  import Thermometer from '@lucide/svelte/icons/thermometer'
  import LoaderPinwheel from '@lucide/svelte/icons/loader-pinwheel'
  import Zap from '@lucide/svelte/icons/zap'
  import ExternalLink from '@lucide/svelte/icons/external-link'
  import Wrench from '@lucide/svelte/icons/wrench'
  import Layers from '@lucide/svelte/icons/layers'
  import { ent, type Chassis, type Sensor, type KSMInfo } from '../enterprise'
  import { formatBytes } from '../format'
  import { cluster } from '../cluster.svelte'
  import { session } from '../session.svelte'
  import { toasts } from '../toast.svelte'
  import EvacuateDialog from './EvacuateDialog.svelte'

  let { hostname }: { hostname: string } = $props()

  let c = $state<Chassis | null>(null)
  let ksm = $state<KSMInfo | null>(null)
  let ksmBusy = $state(false)
  let unavailable = $state(false)
  let evacuating = $state(false)
  let showAll = $state(false)

  async function load() {
    try {
      c = await ent.chassis()
    } catch {
      unavailable = true
    }
    try {
      ksm = await ent.ksm()
    } catch {
      // KSM unsupported on this host
    }
  }

  async function toggleKSM() {
    if (!ksm || ksmBusy || !session.can('admin')) return
    ksmBusy = true
    try {
      const next = !ksm.active
      ksm = await ent.setKsm(next)
      toasts.push({
        kind: 'info',
        title: next ? t('KSM Memory Deduplication enabled') : t('KSM Memory Deduplication stopped'),
        detail: next ? t('Kernel is merging duplicate memory pages across virtual machines.') : t('Page merging suspended.'),
      })
    } catch (e: any) {
      toasts.push({ kind: 'error', title: t('Failed to update KSM'), detail: e?.message })
    } finally {
      ksmBusy = false
    }
  }

  $effect(() => {
    void load()
    const t = setInterval(() => void load(), 10_000) // sensors change slowly
    return () => clearInterval(t)
  })

  const by = (kind: Sensor['kind']) => (c?.sensors ?? []).filter((s) => s.kind === kind)
  let temps = $derived(by('temperature'))
  let fans = $derived(by('fan'))
  let power = $derived(by('power'))
  let psys = $derived(power.length === 1 && power[0].chip === 'intel-rapl' && power[0].label === 'PSYS')
  let hottest = $derived(temps.reduce<Sensor | null>((a, s) => (!a || s.value > a.value ? s : a), null))
  const level = (s: Sensor) => (s.crit && s.value >= s.crit - 5 ? 'danger' : s.max && s.value >= s.max - 5 ? 'warn' : s.value >= 85 ? 'warn' : '')
  const uptime = (sec?: number) => {
    if (!sec) return ''
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60)
    return d ? `${d} d ${h} h` : h ? `${h} h ${m} min` : `${m} min`
  }
  let model = $derived([c?.vendor, c?.product].filter(Boolean).join(' ') || t('Unknown hardware'))
</script>

{#if !unavailable}
  <section class="ui-panel chassis">
    <div class="id">
      <Server size={22} />
      <div class="txt">
        <strong>{hostname}</strong>
        <span class="muted">{model}{c?.chassisType ? ` · ${c.chassisType}` : ''}{c?.virtual ? ` · ${t('virtual machine (nested)')}` : ''}</span>
        <span class="muted mono small">
          {#if c?.serial}S/N {c.serial} · {/if}{#if c?.biosVersion}BIOS {c.biosVersion}{c.biosDate ? ` (${c.biosDate})` : ''} · {/if}{c?.os ?? ''}{c?.kernel ? ` · kernel ${c.kernel}` : ''}{c?.uptimeSec ? ` · ${t('up {time}', { time: uptime(c.uptimeSec) })}` : ''}
        </span>
      </div>
    </div>
    <div class="readings">
      {#if hottest}
        <span class="r {level(hottest)}" title="{hottest.chip}: {hottest.label}">
          <Thermometer size={16}>
            <circle cx="12" cy="18" r="3" stroke="none" fill="var(--danger)" />
            <path class="mercury" d="M12 18V4" stroke="var(--danger)" />
          </Thermometer>
          {hottest.value.toFixed(0)}°C <span class="muted">{t('max of {n}', { n: temps.length })}</span>
        </span>
      {/if}
      {#if fans.length}<span class="r"><LoaderPinwheel size={16} class={fans.some((f) => f.value > 0) ? 'spinning' : ''} /> {fans.map((f) => f.value.toFixed(0)).join(' / ')} RPM</span>{/if}
      {#if power.length}
        <span class="r" title={psys ? t('Average platform power (Intel RAPL PSYS). Wall power may differ.') : undefined}>
          <Zap size={16} class="power-bolt" />
          {psys ? power[0].value.toLocaleString(i18n.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : power.reduce((n, p) => n + p.value, 0).toFixed(0)} W
        </span>
      {/if}
      {#if c && !c.sensors.length}<span class="muted small">{t('No sensors reported (install lm-sensors drivers, or this is a VM)')}</span>{/if}
    </div>
    <div class="acts">
      {#if c?.bmc}<a class="ui-btn sm" href={c.bmc.url} target="_blank" rel="noopener noreferrer" title={t('Management controller (from the HA fence agent)')}><ExternalLink size={13} /> {t('BMC')}</a>{/if}
      {#if ksm?.supported}
        <button
          class="ui-btn sm ghost"
          class:active={ksm.active}
          onclick={toggleKSM}
          disabled={ksmBusy || !session.can('admin')}
          title={session.can('admin') ? t('Toggle Kernel Samepage Merging memory deduplication') : session.why('admin')}
        >
          <Layers size={13} />
          {ksm.active ? t('KSM: {saved} saved', { saved: formatBytes(ksm.savedBytes) }) : t('KSM: Off')}
        </button>
      {/if}
      {#if c?.sensors.length}<button class="ui-btn sm ghost" onclick={() => (showAll = !showAll)}>{showAll ? t('Hide sensors') : t('All sensors')}</button>{/if}
      {#if cluster.clustered && session.can('admin')}<button class="ui-btn sm" onclick={() => (evacuating = true)}><Wrench size={13} /> {t('Maintenance…')}</button>{/if}
    </div>

    {#if showAll && c}
      <div class="sensors mono">
        {#each c.sensors as s, i (i)}
          <span class={level(s)}>{s.chip} · {s.label}: <b>{s.kind === 'voltage' ? s.value.toFixed(2) : s.value.toFixed(s.kind === 'power' ? 1 : 0)} {s.unit}</b>{s.crit ? ` (crit ${s.crit})` : s.max ? ` (max ${s.max})` : ''}</span>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<EvacuateDialog bind:open={evacuating} />

<style>
  .chassis {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto auto;
    align-items: center;
    gap: var(--space-3) var(--space-5);
    margin-bottom: var(--grid-gap);
    padding: var(--space-4) var(--card-pad);
  }
  .id {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
    color: var(--text-3);
  }
  .txt {
    display: flex;
    flex-direction: column;
    min-width: 0;
    color: var(--text);
  }
  .txt span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .readings,
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .readings {
    gap: var(--space-4);
  }
  .acts {
    justify-content: flex-end;
  }
  .r {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    font-weight: var(--fw-medium);
    white-space: nowrap;
  }
  @media (prefers-reduced-motion: no-preference) {
    .r :global(.spinning) {
      animation: rotate 0.8s linear infinite;
    }
    .r :global(.power-bolt) {
      stroke: var(--term-black);
      stroke-width: 1.5;
      animation: power-pulse 2.5s ease-in-out infinite;
    }
    .mercury {
      transform-origin: 12px 18px;
      animation: rise 1.8s ease-in-out infinite alternate;
    }
  }
  @keyframes rotate {
    to { transform: rotate(1turn); }
  }
  @keyframes power-pulse {
    0%, 8%, 24%, 32%, 48%, 100% { fill: var(--term-bright-yellow); }
    16%, 40% {
      fill: var(--term-bright-white);
      transform: scale(1.2);
      filter: drop-shadow(0 0 3px var(--term-yellow));
    }
  }
  @keyframes rise {
    from { transform: scaleY(0.2); }
    to { transform: scaleY(1); }
  }
  .r.warn,
  .sensors .warn {
    color: var(--warn);
  }
  .r.danger,
  .sensors .danger {
    color: var(--danger);
  }
  .acts .active {
    border-color: var(--accent);
    color: var(--accent);
  }
  .sensors {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
    gap: var(--space-1) var(--space-4);
    padding-top: var(--space-2);
    border-top: var(--border-w) solid var(--border);
    font-size: var(--fs-label);
  }
  .muted {
    color: var(--text-2);
    font-size: var(--fs-small);
  }
  .small {
    font-size: var(--fs-micro);
  }
  @media (max-width: 1200px) {
    .chassis {
      grid-template-columns: minmax(0, 1fr);
    }
    .acts {
      justify-content: flex-start;
    }
  }
</style>

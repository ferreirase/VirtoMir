<script lang="ts">
  import { t } from '../i18n.svelte'
  // The bar above every page: where you are, search / commands, and only the signals that
  // need attention (an update, lost quorum, a full or stopped pool, alerts, running tasks).
  import { live } from '../live.svelte'
  import { router } from '../router.svelte'
  import { cluster } from '../cluster.svelte'
  import { alerts } from '../alerts.svelte'
  import { session } from '../session.svelte'
  import { api, poolFills, type Job } from '../api'
  import { ent } from '../enterprise'
  import Search from '@lucide/svelte/icons/search'
  import Plus from '@lucide/svelte/icons/plus'
  import ListChecks from '@lucide/svelte/icons/list-checks'
  import Bell from '@lucide/svelte/icons/bell'
  import ArrowUpCircle from '@lucide/svelte/icons/circle-arrow-up'
  import TriangleAlert from '@lucide/svelte/icons/triangle-alert'
  import Menu from '@lucide/svelte/icons/menu'
  import { nav } from '../nav.svelte'

  let newer = $state('')
  let quorum = $state<{ votes: number; total: number; ok: boolean } | null>(null)
  let storage = $state<{ stopped: number; full?: { name: string; pct: number } }>({ stopped: 0 })
  let storageIssue = $derived(
    storage.stopped ? t('Stopped storage pools: {n}', { n: storage.stopped }) : storage.full ? t('{name} is {pct}% full', storage.full) : '',
  )
  let running = $state(0)

  $effect(() => {
    void api.get<{ available: boolean; latest?: { tag: string; version: string } }>('/api/v1/update')
      .then((u) => (newer = u.available ? (u.latest?.tag ?? u.latest?.version ?? '') : ''))
      .catch(() => {})
    const poll = async () => {
      try {
        const pools = await api.pools()
        const stopped = pools.filter((p) => !p.active)
        const full = pools.find((p) => p.active && poolFills(p) && p.capacityBytes > 0 && p.allocationBytes / p.capacityBytes > 0.9)
        storage = { stopped: stopped.length, full: full && { name: full.name, pct: Math.round((full.allocationBytes / full.capacityBytes) * 100) } }
      } catch {
        storage = { stopped: 0 }
      }
      try {
        running = (await api.jobs()).filter((j: Job) => j.state === 'running').length
      } catch {
        /* the connection banner covers outages */
      }
      if (cluster.clustered) {
        try {
          const s = await ent.haStatus()
          quorum = { votes: s.quorum.votes, total: s.quorum.totalVotes, ok: s.quorum.quorate }
        } catch {
          quorum = null
        }
      } else quorum = null
    }
    void poll()
    const iv = setInterval(() => void poll(), 10_000)
    return () => clearInterval(iv)
  })

  const PAGE: Record<string, string> = $derived({
    overview: t('Overview'), machines: t('Machines'), containers: t('Containers'), container: t('Containers'),
    hypervisors: t('Other hypervisors'), 'hypervisor-machine': t('Other hypervisors'),
    new: t('New machine'), import: t('Import'), 'platform-import': t('Import'), storage: t('Storage'),
    networks: t('Networks'), backups: t('Backups'), alerts: t('Alerts'), activity: t('Activity'), account: t('Account'),
    hardware: t('Hardware'), reports: t('Reports'), insights: t('Insights'), cluster: t('Cluster'), setup: t('Setup'),
    library: t('Content Library'), sdn: t('SDN'), ceph: t('Ceph'), physnet: t('Physical network'), k8s: t('Kubernetes'),
    baremetal: t('Bare metal'), projects: t('Projects'), catalog: t('Catalog'), settings: t('Host settings'),
    compliance: t('Compliance'), 'vmware-import': t('Import'),
  })
  let hostName = $derived((cluster.clustered ? cluster.current?.name : null) ?? live.host?.hostname?.split('.')[0] ?? '')
  let machineName = $derived(
    router.route.name === 'machine' ? (live.snapshot?.domains.find((d) => d.uuid === (router.route as { uuid: string }).uuid)?.name ?? '') : '',
  )
  let pageName = $derived(router.route.name === 'machine' ? t('Machines') : (PAGE[router.route.name] ?? ''))

  const openPalette = () => window.dispatchEvent(new CustomEvent('open-command-palette'))
  const toggleDrawer = () => window.dispatchEvent(new CustomEvent('toggle-drawer'))
  const isMac = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform)
</script>

<header class="bar">
  {#if nav.mode === 'drawer'}
    <button id="nav-toggle" class="icon-btn" title={t('Open menu')} aria-label={t('Open menu')} aria-expanded={nav.open} onclick={() => (nav.open = true)}><Menu size={18} /></button>
  {/if}
  <nav class="crumbs" aria-label={t('Location')}>
    {#if hostName}<span class="host">{hostName}</span>{#if pageName}<span class="sep">/</span>{/if}{/if}
    {#if machineName}
      <a href="/machines" onclick={router.link}>{pageName}</a><span class="sep">/</span><span class="here">{machineName}</span>
    {:else}
      <span class="here">{pageName}</span>
    {/if}
  </nav>

  <button class="search" onclick={openPalette} title={t('Search machines and pages, or run a command')}>
    <Search size={14} />
    <span>{t('Search or run a command…')}</span>
    <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
  </button>

  <div class="right">
    {#if newer}
      <a class="signal accent" href="/settings" onclick={router.link} title={t('A newer homelab release is available')}><ArrowUpCircle size={14} /> <span class="text">{newer}</span></a>
    {/if}
    {#if quorum && !quorum.ok}
      <a class="signal danger" href="/cluster" onclick={router.link} title={t('High availability: this host sees {votes} of {total} votes', { votes: quorum.votes, total: quorum.total })}><TriangleAlert size={14} /> <span class="text">{t('No quorum')}</span></a>
    {/if}
    {#if storageIssue}
      <a class="signal warn" href="/storage" onclick={router.link} title={storageIssue}><TriangleAlert size={14} /> <span class="text">{storageIssue}</span></a>
    {/if}
    <a class="bell" href="/alerts" onclick={router.link} title={t('Alerts')} aria-label={t('Alerts')}><Bell size={16} />{#if alerts.open > 0}<span class="dot-count" class:crit={alerts.critical}>{alerts.open}</span>{/if}</a>
    <button class="icon-btn" onclick={toggleDrawer} title={t('Tasks, recent changes and API calls (`)')}>
      <ListChecks size={16} />
      {#if running}<span class="dot-count">{running}</span>{/if}
    </button>
    {#if session.canCreate}
      <a class="ui-btn primary sm" href="/machines/new" onclick={router.link} title={t('New machine')}><Plus size={14} /> <span class="text">{t('New machine')}</span></a>
    {/if}
  </div>
</header>

<style>
  .bar {
    position: sticky;
    z-index: var(--z-header);
    top: 0;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: var(--topbar-h);
    padding: 0 var(--space-5);
    border-bottom: var(--border-w) solid var(--border);
    background: var(--surface);
  }
  .crumbs {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    overflow: hidden;
    font-size: var(--fs-small);
    white-space: nowrap;
  }
  .crumbs a,
  .host {
    color: var(--text-2);
    text-decoration: none;
  }
  .crumbs a:hover {
    color: var(--text);
  }
  .sep {
    color: var(--text-3);
  }
  .here {
    overflow: hidden;
    color: var(--text);
    font-weight: var(--fw-semibold);
    text-overflow: ellipsis;
  }
  .search {
    display: flex;
    flex: 0 1 380px;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    height: var(--control-h);
    padding: 0 var(--space-3);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-pill);
    background: var(--bg-elev);
    color: var(--text-3);
    font-size: var(--fs-small);
    white-space: nowrap;
    cursor: pointer;
  }
  .search:hover {
    border-color: var(--border-strong);
    color: var(--text);
  }
  .search span {
    flex: 1;
    overflow: hidden;
    text-align: left;
    text-overflow: ellipsis;
  }
  kbd {
    padding: 0 var(--space-2);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-xs);
    background: var(--surface);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }
  .right {
    display: flex;
    flex: 1 1 0;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-2);
    white-space: nowrap;
  }
  .signal {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    height: var(--control-h-sm);
    padding: 0 var(--space-3);
    border-radius: var(--radius-pill);
    background: var(--idle-soft);
    color: var(--text);
    font-size: var(--fs-label);
    font-weight: var(--fw-semibold);
    text-decoration: none;
  }
  .signal.accent {
    background: var(--accent-soft);
    color: var(--accent);
  }
  .signal.warn {
    background: var(--warn-soft);
    color: var(--warn);
  }
  .signal.danger {
    background: var(--danger-soft);
    color: var(--danger);
  }
  .icon-btn {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: var(--control-h);
    height: var(--control-h);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--surface);
    color: var(--text);
    cursor: pointer;
  }
  .icon-btn:hover {
    background: var(--surface-hover);
  }
  .bell {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: var(--control-h);
    height: var(--control-h);
    border-radius: var(--radius-sm);
    color: var(--text);
  }
  .bell:hover {
    background: var(--surface-hover);
  }
  .bell .dot-count {
    top: 0;
    right: 0;
    /* The soft tint over the bar's colour, so the bell does not show through. */
    background: linear-gradient(var(--warn-soft), var(--warn-soft)), var(--surface);
    color: var(--warn);
  }
  .bell .dot-count.crit {
    background: linear-gradient(var(--danger-soft), var(--danger-soft)), var(--surface);
    color: var(--danger);
  }
  .dot-count {
    position: absolute;
    top: calc(-1 * var(--space-1));
    right: calc(-1 * var(--space-1));
    min-width: var(--space-4);
    padding: 0 var(--space-1);
    border-radius: var(--radius-pill);
    background: var(--warn);
    color: var(--on-status);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: var(--fw-semibold);
    line-height: var(--space-4);
  }
  @media (max-width: 1100px) {
    .search span,
    .search kbd {
      display: none;
    }
    .search {
      flex: none;
    }
  }
  @media (max-width: 640px) {
    .bar {
      gap: var(--space-2);
      padding: 0 var(--space-3);
    }
    .text,
    .host,
    .host + .sep {
      display: none;
    }
  }
</style>

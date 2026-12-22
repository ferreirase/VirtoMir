<script lang="ts">
  import { slide } from 'svelte/transition'
  import { tooltip } from '../ui/tooltip'
  import { cubicOut } from 'svelte/easing'
  import { t, i18n, LANGS, setLang } from '../i18n.svelte'
  import Server from '@lucide/svelte/icons/server'
  import Gauge from '@lucide/svelte/icons/gauge'
  import Sun from '@lucide/svelte/icons/sun'
  import Moon from '@lucide/svelte/icons/moon'
  import MonitorCog from '@lucide/svelte/icons/monitor-cog'
  import HardDrive from '@lucide/svelte/icons/hard-drive'
  import Database from '@lucide/svelte/icons/database'
  import Network from '@lucide/svelte/icons/network'
  import Waypoints from '@lucide/svelte/icons/waypoints'
  import RouterIcon from '@lucide/svelte/icons/router'
  import Ship from '@lucide/svelte/icons/ship-wheel'
  import ServerCog from '@lucide/svelte/icons/server-cog'
  import Plus from '@lucide/svelte/icons/plus'
  import LogOut from '@lucide/svelte/icons/log-out'
  import UserRound from '@lucide/svelte/icons/user-round'
  import ClockArrowUp from '@lucide/svelte/icons/clock-arrow-up'
  import Archive from '@lucide/svelte/icons/archive'
  import ContainerIcon from '@lucide/svelte/icons/container'
  import Boxes from '@lucide/svelte/icons/boxes'
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal'
  import Layers from '@lucide/svelte/icons/layers'
  import CircuitBoard from '@lucide/svelte/icons/circuit-board'
  import FileText from '@lucide/svelte/icons/file-text'
  import TrendingUp from '@lucide/svelte/icons/trending-up'
  import ShieldCheck from '@lucide/svelte/icons/shield-check'
  import FolderKanban from '@lucide/svelte/icons/folder-kanban'
  import ShoppingBag from '@lucide/svelte/icons/shopping-bag'
  import BookOpen from '@lucide/svelte/icons/book-open'
  import Check from '@lucide/svelte/icons/check'
  import ChevronRight from '@lucide/svelte/icons/chevron-right'
  import Settings from '@lucide/svelte/icons/settings'
  import PanelLeftClose from '@lucide/svelte/icons/panel-left-close'
  import PanelLeftOpen from '@lucide/svelte/icons/panel-left-open'
  import X from '@lucide/svelte/icons/x'
  import { nav } from '../nav.svelte'
  import { cluster } from '../cluster.svelte'
  import { alerts } from '../alerts.svelte'
  import { session } from '../session.svelte'
  import { isActive, live } from '../live.svelte'
  import { machineHref, router } from '../router.svelte'
  import { theme, type ThemePref } from '../theme.svelte'


  type Status = 'up' | 'degraded' | 'down' | 'pending'
  let status = $derived<Status>(
    !live.streamOpen ? 'down' : live.snapshot?.connected === false ? 'degraded' : live.snapshot ? 'up' : 'pending',
  )
  const STATUS_TEXT: Record<Status, string> = $derived({
    up: t('Connected'),
    degraded: t('libvirt unreachable'),
    down: t('homelab unreachable'),
    pending: t('Connecting…'),
  })

  type NavItem = { name: string; href: string; label: string; icon: typeof Server; role: 'viewer' | 'operator' | 'admin'; beta?: boolean }
  // Daily single-host work is always visible, under three headings; everything else lives in
  // groups that open on demand (P1: nothing is hidden for good, it is one click deeper).
  const SECTIONS: { label: string; items: NavItem[] }[] = $derived([
    {
      label: t('General'),
      items: [
        { name: 'overview', href: '/', label: t('Overview'), icon: Gauge, role: 'viewer' },
      ],
    },
    {
      label: t('Compute'),
      items: [
        { name: 'machines', href: '/machines', label: t('Machines'), icon: Boxes, role: 'viewer' },
        { name: 'containers', href: '/containers', label: t('Containers'), icon: ContainerIcon, role: 'viewer' },
        { name: 'hardware', href: '/hardware', label: t('Hardware'), icon: CircuitBoard, role: 'viewer' },
      ],
    },
    {
      label: t('Data and network'),
      items: [
        { name: 'storage', href: '/storage', label: t('Storage'), icon: HardDrive, role: 'viewer' },
        { name: 'networks', href: '/networks', label: t('Networks'), icon: Network, role: 'viewer' },
        { name: 'backups', href: '/backups', label: t('Backups'), icon: Archive, role: 'viewer' },
      ],
    },
  ])
  type Group = { id: string; label: string; icon: typeof Server; items: NavItem[] }
  let GROUPS = $derived<Group[]>(
    [
      {
        id: 'ops',
        label: t('Operations'),
        icon: TrendingUp,
        items: [
          { name: 'insights', href: '/insights', label: t('Insights'), icon: TrendingUp, role: 'viewer' },
          { name: 'reports', href: '/reports', label: t('Reports'), icon: FileText, role: 'viewer' },
          { name: 'compliance', href: '/compliance', label: t('Compliance'), icon: ShieldCheck, role: 'viewer' },
          { name: 'profiles', href: '/profiles', label: t('Profiles'), icon: SlidersHorizontal, role: 'viewer' },
          { name: 'library', href: '/library', label: t('Content Library'), icon: BookOpen, role: 'viewer' },
          { name: 'activity', href: '/activity', label: t('Activity'), icon: ClockArrowUp, role: 'admin' },
        ] satisfies NavItem[],
      },
      {
        id: 'dc',
        label: t('Datacenter'),
        icon: Server,
        items: [
          // Cluster: admins always (that is where hosts are added), others once there is one.
          ...(session.can('admin') || cluster.clustered ? [{ name: 'cluster', href: '/cluster', label: t('Cluster'), icon: Server, role: 'viewer' } as NavItem] : []),
          { name: 'hypervisors', href: '/hypervisors', label: t('Other hypervisors'), icon: Layers, role: 'viewer', beta: true },
          { name: 'ceph', href: '/ceph', label: t('Ceph'), icon: Database, role: 'viewer', beta: true },
          { name: 'sdn', href: '/sdn', label: t('SDN'), icon: Waypoints, role: 'viewer', beta: true },
          { name: 'physnet', href: '/physnet', label: t('Physical network'), icon: RouterIcon, role: 'viewer' },
          { name: 'k8s', href: '/kubernetes', label: t('Kubernetes'), icon: Ship, role: 'viewer', beta: true },
          { name: 'baremetal', href: '/baremetal', label: t('Bare metal'), icon: ServerCog, role: 'viewer', beta: true },
        ] satisfies NavItem[],
      },
      {
        id: 'tenancy',
        label: t('Self-service'),
        icon: FolderKanban,
        items: [
          { name: 'projects', href: '/projects', label: t('Projects'), icon: FolderKanban, role: 'admin' },
          { name: 'catalog', href: '/catalog', label: t('Catalog'), icon: ShoppingBag, role: 'viewer' },
        ] satisfies NavItem[],
      },
    ]
      .map((g) => ({ ...g, items: g.items.filter((n) => (session.role === 'member' ? n.name === 'catalog' : session.can(n.role))) }))
      .filter((g) => g.items.length > 0),
  )
  let sections = $derived(
    SECTIONS.map((g) => ({ ...g, items: g.items.filter((n) => session.can(n.role)) })).filter((g) => g.items.length > 0),
  )

  // Lists grow and shrink with the panel. Script transitions ignore the stylesheet's reduced-motion rule.
  const unfold = { duration: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160, easing: cubicOut }

  // The rail hides the sub-lists, so the browser clamps the scroll position: remember it and put it
  // back on reopening, frame by frame while the lists grow to their full height again.
  let list = $state<HTMLElement>()
  let kept = 0
  let restoring = false
  $effect(() => {
    if (nav.mode !== 'full' || !list) return
    const el = list
    const until = performance.now() + unfold.duration + 100
    let frame = 0
    restoring = true
    const step = () => {
      el.scrollTop = kept
      if (performance.now() < until) frame = requestAnimationFrame(step)
      else restoring = false
    }
    step()
    return () => cancelAnimationFrame(frame)
  })

  // The wheel never reaches the page behind: it scrolls what is under the pointer inside the
  // sidebar, and is swallowed when there is nothing left to scroll (Ctrl+wheel still zooms).
  $effect(() => {
    const aside = drawer
    if (!aside) return
    const onwheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      for (let el = e.target as HTMLElement | null; el && el !== aside; el = el.parentElement) {
        const room = e.deltaY < 0 ? el.scrollTop : el.scrollHeight - el.clientHeight - el.scrollTop
        if (room >= 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return
      }
      e.preventDefault()
    }
    aside.addEventListener('wheel', onwheel, { passive: false })
    return () => aside.removeEventListener('wheel', onwheel)
  })

  // Account, host settings and sign-out sit behind the user's picture, in a popover beside the
  // sidebar (the browser closes it on Escape and on a click outside).
  let userMenu = $state<HTMLElement>()
  let userOpen = $state(false)
  $effect(() => {
    void nav.mode
    if (userMenu?.matches(':popover-open')) userMenu.hidePopover()
  })

  // The phone drawer takes the focus while open and gives it back to its button.
  let drawer = $state<HTMLElement>()
  let wasOpen = false
  $effect(() => {
    if (nav.open) drawer?.focus()
    else if (wasOpen) document.getElementById('nav-toggle')?.focus()
    wasOpen = nav.open
  })

  // Which groups are open: remembered per browser; a cluster opens Datacenter by default,
  // and the group of the page being shown is always open.
  const OPEN_KEY = 'virtomir.nav.open'
  let opened = $state<Record<string, boolean>>(readOpen())
  function readOpen(): Record<string, boolean> {
    try {
      return JSON.parse(localStorage.getItem(OPEN_KEY) ?? '{}') ?? {}
    } catch {
      return {}
    }
  }
  function toggle(id: string) {
    opened = { ...opened, [id]: !isOpen(id) }
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify(opened))
    } catch {
      /* private mode: the choice lasts until the page reloads */
    }
  }
  const isAt = (n: NavItem) =>
    router.route.name === n.name ||
    (n.name === 'containers' && router.route.name === 'container') ||
    (n.name === 'hypervisors' && router.route.name === 'hypervisor-machine')
  const holdsRoute = (g: Group) => g.items.some((n) => isAt(n))
  let hostName = $derived((cluster.clustered ? cluster.current?.name : null) ?? live.host?.hostname?.split('.')[0] ?? '…')
  let hostsOpen = $state(false)
  let hostsShown = $derived(hostsOpen && cluster.clustered && nav.mode !== 'rail')
  function toggleHosts() {
    if (nav.mode !== 'rail') return void (hostsOpen = !hostsOpen)
    nav.toggleCollapsed()
    hostsOpen = true
  }

  // The rail has no room for a group's items: its button opens the sidebar on that group.
  function openGroup(id: string) {
    if (nav.mode !== 'rail') return toggle(id)
    nav.toggleCollapsed()
    if (!isOpen(id)) toggle(id)
  }
  // A click anywhere else puts the full sidebar away.
  function clickOutside(e: MouseEvent) {
    if (nav.mode === 'full' && drawer && !e.composedPath().includes(drawer)) nav.toggleCollapsed()
  }
  // Ctrl+B (⌘B) opens and closes it; fields and consoles keep the keys for themselves.
  function shortcut(e: KeyboardEvent) {
    if (e.key.toLowerCase() !== 'b' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.defaultPrevented) return
    if ((e.target as Element).closest?.('input, textarea, select, canvas, [contenteditable]')) return
    e.preventDefault()
    if (nav.mode === 'drawer') nav.open = !nav.open
    else nav.toggleCollapsed()
  }
  // A click on the empty part of the rail opens it; its icons keep doing their own thing.
  function openFromRail(e: MouseEvent) {
    if (nav.mode === 'rail' && !(e.target as Element).closest('a, button, [popover]')) nav.toggleCollapsed()
  }
  function isOpen(id: string): boolean {
    return opened[id] ?? (id === 'dc' && cluster.clustered)
  }
  let domains = $derived(live.snapshot?.domains ?? [])
  let vmFilter = $state('')
  let filteredDomains = $derived(
    vmFilter.trim() ? domains.filter((d) => d.name.toLowerCase().includes(vmFilter.toLowerCase())) : domains,
  )
  let current = $derived(router.route.name === 'machine' ? router.route.uuid : null)


  const THEMES: { key: ThemePref; icon: typeof Sun; label: string }[] = $derived([
    { key: 'light', icon: Sun, label: t('Light') },
    { key: 'system', icon: MonitorCog, label: t('Match system') },
    { key: 'dark', icon: Moon, label: t('Dark') },
  ])
</script>

<svelte:window onclickcapture={clickOutside} onkeydown={shortcut} />

<!-- The click on empty space is a mouse shortcut; the button and Ctrl+B do the same. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<aside
  class={nav.mode}
  class:open={nav.open}
  bind:this={drawer}
  tabindex="-1"
  onclick={openFromRail}
>
  <div class="brand">
    <a class="logo" href="/" onclick={router.link} use:tooltip={'homelab'}>
      <img src={theme.logo} alt="homelab" width="26" height="26" />
      <span class="wordmark">homelab</span>
    </a>
    {#if nav.mode === 'drawer'}
      <button class="icon" use:tooltip={t('Close menu')} aria-label={t('Close menu')} onclick={() => (nav.open = false)}><X size={16} /></button>
    {:else}
      {@const closed = nav.mode === 'rail'}
      {@const label = closed ? t('Expand sidebar') : t('Collapse sidebar')}
      <button class="edge" use:tooltip={`${label} (Ctrl+B)`} aria-label={label} aria-expanded={!closed} onclick={() => nav.toggleCollapsed()}>
        {#if closed}<PanelLeftOpen size={14} />{:else}<PanelLeftClose size={14} />{/if}
      </button>
    {/if}
  </div>

  <div class="host" class:open={hostsShown}>
    <!-- One card: the host on screen and, in a cluster, the list to switch to another. -->
    <svelte:element
      this={cluster.clustered ? 'button' : 'div'}
      class="host-card"
      role={cluster.clustered ? 'button' : 'group'}
      type={cluster.clustered ? 'button' : undefined}
      use:tooltip={nav.mode === 'rail' ? `${hostName} · ${STATUS_TEXT[status]}` : undefined}
      aria-expanded={cluster.clustered ? hostsShown : undefined}
      onclick={cluster.clustered ? toggleHosts : undefined}
    >
      <span class="host-icon">
        <Server size={16} />
        <span class="host-dot {status}"></span>
        {#if cluster.clustered}<span class="host-count" class:crit={cluster.members.some((m) => !m.reachable)}>{cluster.members.length}</span>{/if}
      </span>
      <span class="host-text">
        <span class="host-name">{hostName}</span>
        <span class="host-status">{status === 'up' ? (cluster.clustered ? t('{length} hosts in cluster', { length: cluster.members.length }) : t('Connected')) : STATUS_TEXT[status]}</span>
      </span>
      {#if cluster.clustered}<ChevronRight size={13} class="host-chev" />{/if}
    </svelte:element>
    {#if hostsShown}
      <div class="hosts" transition:slide={unfold} role="radiogroup" aria-label={t('Shown host')}>
        {#each cluster.members as m (m.id)}
          {@const here = m.id === cluster.current?.id}
          <button
            class="item other-host"
            role="radio"
            aria-checked={here}
            disabled={!m.reachable && !here}
            use:tooltip={here ? undefined : m.reachable ? t('Show {name}', { name: m.name }) : (m.error ?? t('Not reachable'))}
            onclick={() => ((hostsOpen = false), here || cluster.open(m.id))}
          >
            <span class="mdot" class:on={m.reachable} class:crashed={!m.reachable}></span>
            <span class="mname">{m.name}</span>
            {#if here}<Check size={13} />{/if}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <nav aria-label={t('Main')} bind:this={list} onscroll={() => nav.mode === 'full' && !restoring && (kept = list!.scrollTop)}>
    {#each sections as section (section.label)}
    <p class="section">{section.label}</p>
    {#each section.items as n (n.name)}
      {@const Icon = n.icon}
      <a
        class="item"
        class:active={router.route.name === n.name || (nav.mode === 'rail' && n.name === 'machines' && (current !== null || router.route.name === 'new')) || (n.name === 'containers' && router.route.name === 'container')}
        href={router.scoped(n.href)}
        use:tooltip={nav.mode === 'rail' ? n.label : undefined}
        aria-current={router.route.name === n.name ? 'page' : undefined}
        onclick={router.link}
      >
        <Icon size={16} />
        <span class="label">{n.label}</span>
        {#if n.name === 'machines' && domains.length > 0}
          <span class="count">{domains.length}</span>
        {/if}
      </a>
      {#if n.name === 'machines' && nav.mode !== 'rail'}
        <!-- The machines themselves, right under "Machines". -->
        <div class="unfold" transition:slide={unfold}>
        {#if domains.length > 6}
          <input class="filter" type="search" bind:value={vmFilter} placeholder={t('Filter')} spellcheck="false" aria-label={t('Filter machines')} />
        {/if}
        <div class="machines" aria-label={t('Machines')}>
          {#each filteredDomains as d (d.uuid)}
            <a
              class="item machine"
              class:active={current === d.uuid}
              href={machineHref(d.uuid)}
              aria-current={current === d.uuid ? 'page' : undefined}
              onclick={router.link}
              use:tooltip={`${d.name}: ${d.state}`}
            >
              <span class="mdot" class:on={isActive(d.state)} class:paused={d.state === 'paused'} class:crashed={d.state === 'crashed'}></span>
              <span class="mname">{d.name}</span>
              {#if d.template}<span class="tag">{t('template')}</span>{/if}
            </a>
          {/each}
          {#if session.canCreate}
            <a class="item machine add" class:active={router.route.name === 'new'} href="/machines/new" aria-current={router.route.name === 'new' ? 'page' : undefined} onclick={router.link}>
              <Plus size={13} />
              <span class="mname">{t('New machine')}</span>
            </a>
          {/if}
        </div>
        </div>
      {/if}
    {/each}
    {/each}
    {#each GROUPS as g (g.id)}
      {@const open = isOpen(g.id) || holdsRoute(g)}
      {@const rail = nav.mode === 'rail'}
      <button class="group" class:active={rail && holdsRoute(g)} use:tooltip={rail ? g.label : undefined} aria-label={g.label} aria-expanded={open && !rail} onclick={() => openGroup(g.id)} disabled={!rail && holdsRoute(g)}>
        {#if rail}
          {@const GroupIcon = g.icon}
          <GroupIcon size={16} />
        {:else}
          <ChevronRight size={13} class="chev" />
        {/if}
        <span class="label">{g.label}</span>
        {#if !open}<span class="gcount">{g.items.length}</span>{/if}
      </button>
      {#if open && !rail}
        <div class="unfold" transition:slide={unfold}>
        {#each g.items as n (n.name)}
          {@const Icon = n.icon}
          <a
            class="item sub"
            class:active={isAt(n)}
            href={router.scoped(n.href)}
            use:tooltip={nav.mode === 'rail' ? n.label : undefined}
            aria-current={router.route.name === n.name ? 'page' : undefined}
            onclick={router.link}
          >
            <Icon size={16} />
            <span class="label">{n.label}</span>
            {#if n.beta}<span class="tag" use:tooltip={t('Experimental: tested on nested KVM, not yet on real hardware')}>{t('beta')}</span>{/if}
          </a>
        {/each}
        </div>
      {/if}
    {/each}
  </nav>


  <footer>
    {#if session.info}
      <div class="user">
        <button class="who" class:active={userOpen || router.route.name === 'account' || router.route.name === 'settings'} popovertarget="user-menu" aria-expanded={userOpen} use:tooltip={nav.mode === 'rail' && !userOpen ? (session.info.user ?? t('dev mode')) : undefined}>
          <span class="avatar"><UserRound size={14} /></span>
          <span class="uname">{session.info.user ?? t('dev mode')}<small>{session.role}</small></span>
        </button>
        <div id="user-menu" class="umenu" popover bind:this={userMenu} ontoggle={(e) => (userOpen = e.newState === 'open')}>
          <a class="item" class:active={router.route.name === 'account'} href="/account" use:tooltip={t('Your account, API tokens and updates')} onclick={(e) => (userMenu?.hidePopover(), router.link(e))}>
            <UserRound size={16} /><span class="label">{t('Account')}</span>
          </a>
          {#if session.can('admin')}
            <a class="item" class:active={router.route.name === 'settings'} href="/settings" onclick={(e) => (userMenu?.hidePopover(), router.link(e))}>
              <Settings size={16} /><span class="label">{t('Host settings')}</span>
            </a>
          {/if}
          {#if session.info.user}
            <button class="item" onclick={() => session.logout()}><LogOut size={16} /><span class="label">{t('Sign out')}</span></button>
          {/if}
        </div>
      </div>
    {/if}
    <div class="themes" role="radiogroup" aria-label={t('Theme')}>
      {#each THEMES as t (t.key)}
        {@const Icon = t.icon}
        <button role="radio" aria-checked={theme.pref === t.key} class:active={theme.pref === t.key} use:tooltip={t.label} aria-label={t.label} onclick={() => theme.set(t.key)}>
          <Icon size={14} />
        </button>
      {/each}
    </div>
    <div class="themes langs" role="radiogroup" aria-label="Language / Dil">
      {#each LANGS as l (l.id)}
        <button role="radio" aria-checked={i18n.lang === l.id} class:active={i18n.lang === l.id} use:tooltip={l.label} onclick={() => i18n.lang !== l.id && setLang(l.id)}>{l.id.toUpperCase()}</button>
      {/each}
    </div>
  </footer>
</aside>

<style>
  aside {
    position: sticky;
    z-index: var(--z-dropdown);
    top: 0;
    display: flex;
    flex: none;
    flex-direction: column;
    width: var(--sidebar-w);
    height: 100dvh;
    overflow: hidden;
    border-right: var(--border-w) solid var(--border);
    background: var(--surface);
    transition:
      width var(--dur-nav) var(--ease-nav),
      margin var(--dur-nav) var(--ease-nav),
      box-shadow var(--dur-nav) var(--ease-nav);
  }
  /* Full content keeps its width while the panel grows, and fades in instead of jumping. */
  .full > .brand,
  .full > nav,
  .full > footer {
    width: calc(var(--sidebar-w-full) - var(--border-w));
  }
  /* Text only fades: icons sit at the same place in both widths, so nothing jumps. */
  .label,
  .host-text,
  .section,
  .gcount,
  .count {
    transition: opacity var(--dur-nav) var(--ease-nav), color var(--dur-nav) var(--ease-nav);
  }
  .item > :global(svg),
  .group > :global(svg) {
    flex: none;
  }
  .host-text {
    overflow: hidden;
    white-space: nowrap;
  }
  .unfold {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: var(--space-1);
  }
  .brand {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    min-height: var(--topbar-h);
    padding: 0 var(--space-3) 0 var(--space-4);
  }
  /* Sits on the sidebar's right border; fixed, so the sidebar's clipping does not cut it. */
  .edge {
    position: fixed;
    z-index: 1;
    top: calc((var(--topbar-h) - 24px) / 2);
    left: calc(var(--sidebar-w) - 12px);
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: var(--border-w) solid var(--border-strong);
    border-radius: var(--radius-pill);
    background: var(--surface);
    color: var(--text-2);
    cursor: pointer;
    transition: left var(--dur-nav) var(--ease-nav);
  }
  .edge:hover {
    background: var(--surface-hover);
    color: var(--text);
  }
  .logo {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    color: var(--text);
    text-decoration: none;
  }
  .wordmark {
    font-size: var(--fs-card-title);
    font-weight: var(--fw-semibold);
    letter-spacing: var(--ls-tight);
  }
  .host {
    display: flex;
    flex: none;
    flex-direction: column;
    margin: 0 var(--space-3) var(--space-2);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-2);
  }
  .host-card {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    padding: var(--space-2);
    border: 0;
    border-radius: inherit;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
  }
  button.host-card {
    cursor: pointer;
  }
  button.host-card:hover {
    background: var(--surface-hover);
  }
  .host-icon {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: var(--control-h-sm);
    height: var(--control-h-sm);
    color: var(--text-2);
  }
  .host-icon .host-dot {
    position: absolute;
    right: 2px;
    bottom: 2px;
  }
  .host-count {
    position: absolute;
    top: -2px;
    right: -4px;
    min-width: var(--space-3);
    padding: 0 2px;
    border-radius: var(--radius-pill);
    background: var(--surface-selected);
    color: var(--text);
    font-size: var(--fs-badge);
    line-height: var(--space-3);
    text-align: center;
  }
  .host-count.crit {
    background: var(--danger);
    color: var(--on-status);
  }
  .host :global(.host-chev) {
    flex: none;
    margin-left: auto;
    color: var(--text-3);
    transition: transform var(--dur) var(--ease-out);
  }
  .host.open :global(.host-chev) {
    transform: rotate(90deg);
  }
  .host-dot,
  .mdot {
    flex: none;
    width: var(--space-2);
    height: var(--space-2);
    border-radius: var(--radius-pill);
    background: var(--idle);
  }
  .host-dot.up,
  .mdot.on {
    background: var(--ok);
  }
  .host-dot.degraded,
  .mdot.paused {
    background: var(--warn);
  }
  .host-dot.down,
  .mdot.crashed {
    background: var(--danger);
  }
  .host-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .host-name {
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    font-weight: var(--fw-semibold);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .host-status {
    color: var(--text-3);
    font-size: var(--fs-micro);
  }
  .hosts {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    padding: var(--space-1);
    border-top: var(--border-w) solid var(--border);
  }
  .hosts :global(svg) {
    margin-left: auto;
  }
  /* Icons keep their column in both widths; what differs between them (headings, spacing,
     heights) grows and shrinks over the same time as the panel, so nothing teleports. */
  aside nav > .item,
  aside nav > .group,
  aside nav .sub {
    transition:
      min-height var(--dur-nav) var(--ease-nav),
      margin var(--dur-nav) var(--ease-nav);
  }
  aside nav > .item,
  aside nav .sub {
    padding-left: 11px;
  }
  aside nav .item:not(.machine) > :global(svg) {
    width: 18px;
    height: 18px;
  }
  /* The same height above the list in both widths, so nothing shifts it. */
  .host-card {
    min-height: 52px;
  }
  .section {
    max-height: 32px;
    overflow: hidden;
    white-space: nowrap;
    transition:
      max-height var(--dur-nav) var(--ease-nav),
      margin var(--dur-nav) var(--ease-nav),
      opacity var(--dur-nav) var(--ease-nav);
  }
  aside nav {
    transition: gap var(--dur-nav) var(--ease-nav);
    overscroll-behavior: contain;
    /* Centred like the rail; "safe" keeps the top reachable when the list is taller. */
    justify-content: safe center;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: var(--space-1);
    min-height: 0;
    padding: 0 var(--space-3) var(--space-3);
    overflow-x: hidden;
    overflow-y: auto;
  }
  .section {
    flex: none;
    margin: var(--space-3) 0 0;
    padding: 0 var(--space-2);
    color: var(--text-3);
    font-size: var(--fs-micro);
    font-weight: var(--fw-medium);
    letter-spacing: var(--ls-wide);
  }
  .item {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--space-3);
    min-height: var(--control-h);
    padding: 0 var(--space-2) 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--text-2);
    font-weight: var(--fw-medium);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .item:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text);
  }
  .item.active {
    background: var(--surface-selected);
    color: var(--text);
    font-weight: var(--fw-semibold);
  }
  .item:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .count,
  .tag {
    padding: 0 var(--space-2);
    border-radius: var(--radius-pill);
    background: var(--idle-soft);
    color: var(--text-2);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: var(--fw-semibold);
  }
  .group {
    display: flex;
    flex: none;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--control-h-sm);
    margin-top: var(--space-3);
    padding: 0 var(--space-2) 0 var(--space-3);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--text-3);
    font-size: var(--fs-micro);
    font-weight: var(--fw-medium);
    letter-spacing: var(--ls-wide);
    text-align: left;
    cursor: pointer;
  }
  .group:hover:not(:disabled) {
    background: var(--surface-hover);
    color: var(--text);
  }
  .group.active {
    background: var(--surface-selected);
    color: var(--text);
  }
  .group:disabled {
    cursor: default;
  }
  .group :global(.chev) {
    flex: none;
    transition: transform var(--dur-fast);
  }
  .group[aria-expanded='true'] :global(.chev) {
    transform: rotate(90deg);
  }
  .gcount {
    font-family: var(--font-mono);
  }
  .filter {
    flex: none;
    height: var(--control-h-sm);
    margin-left: var(--space-5);
    padding: 0 var(--space-2);
    border: var(--border-w) solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--bg-elev);
    color: var(--text);
    font-size: var(--fs-small);
  }
  .machines {
    display: flex;
    flex: none;
    flex-direction: column;
    max-height: 32dvh;
    padding-left: var(--space-5);
    overflow-y: auto;
  }
  .machine {
    min-height: var(--control-h-sm);
    font-family: var(--font-mono);
    font-size: var(--fs-label);
    font-weight: var(--fw-regular);
  }
  .mname {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  footer {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3);
    border-top: var(--border-w) solid var(--border);
  }
  .user {
    display: flex;
    flex: 1 1 100%;
    flex-direction: column;
    gap: var(--space-2);
    min-width: 0;
  }
  /* Top layer, so the sidebar's clipping does not cut it; anchored by the sidebar's width. */
  .umenu {
    position: fixed;
    inset: auto auto var(--space-3) var(--sidebar-w-full);
    min-width: 220px;
    margin: 0;
    padding: var(--space-2);
    border: var(--border-w) solid var(--border-strong);
    border-radius: var(--radius-sm);
    background: var(--surface-raised);
    box-shadow: var(--shadow-pop);
    transition:
      opacity var(--dur-fast),
      translate var(--dur-fast);
  }
  .umenu:popover-open {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
  @starting-style {
    .umenu:popover-open {
      opacity: 0;
      translate: calc(-1 * var(--space-3)) 0;
    }
  }
  .rail .umenu {
    left: var(--sidebar-w-collapsed);
  }
  .rail .umenu .label {
    opacity: 1;
  }
  .drawer .umenu {
    inset: auto auto calc(var(--space-7) * 3) var(--space-3);
  }
  .who {
    border: 0;
    background: none;
    font: inherit;
    text-align: left;
    cursor: pointer;
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-2);
    min-width: 120px; /* the theme and language switches wrap below instead of squeezing the name */
    padding: var(--space-1);
    border-radius: var(--radius-sm);
    color: var(--text);
    text-decoration: none;
  }
  .who:hover,
  .who.active {
    background: var(--surface-selected);
  }
  .avatar {
    display: grid;
    flex: none;
    place-items: center;
    width: var(--control-h-sm);
    height: var(--control-h-sm);
    border-radius: var(--radius-pill);
    background: var(--surface-2);
    color: var(--text-2);
  }
  .uname {
    display: flex;
    flex-direction: column;
    min-width: 0;
    overflow: hidden;
    font-size: var(--fs-small);
    font-weight: var(--fw-semibold);
    line-height: var(--lh-tight);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .uname small {
    color: var(--text-3);
    font-weight: var(--fw-regular);
  }
  .icon {
    display: grid;
    flex: none;
    place-items: center;
    width: var(--control-h-sm);
    height: var(--control-h-sm);
    border: 0;
    border-radius: var(--radius-sm);
    background: none;
    color: var(--text-2);
    cursor: pointer;
  }
  .icon:hover,
  .icon.active {
    background: var(--surface-selected);
    color: var(--text);
  }
  .themes {
    display: flex;
    padding: 2px;
    border-radius: var(--radius-sm);
    background: var(--surface-2);
  }
  .themes button {
    display: grid;
    place-items: center;
    width: var(--space-6);
    height: var(--space-6);
    border: 0;
    border-radius: var(--radius-xs);
    background: none;
    color: var(--text-2);
    cursor: pointer;
  }
  .themes button.active {
    background: var(--surface-raised);
    color: var(--text);
    box-shadow: var(--shadow-sm);
  }
  .langs {
    margin-left: auto;
  }
  .langs button {
    width: var(--space-7);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
    font-weight: var(--fw-semibold);
  }

  /* Rail: icons and dots only; every control keeps its name as a tooltip. */
  .rail .wordmark,
  .rail .uname {
    display: none;
  }
  .rail .label,
  .rail .host-text,
  .rail .gcount {
    opacity: 0;
  }
  .rail .host {
    margin-inline: var(--space-2);
  }
  .rail .host-card {
    justify-content: center;
    gap: 0;
    padding-inline: 0;
  }
  .rail .host-text,
  .rail .host :global(.host-chev) {
    position: absolute;
    width: 0;
    overflow: hidden;
  }
  .rail .host :global(.host-chev) {
    display: none;
  }
  .rail .brand {
    justify-content: center;
    padding: 0;
  }
  .rail .who {
    justify-content: center;
  }
  /* Rail: bigger icons, centred in the free height, with room between them. The gap follows the
     window's height, and "safe" keeps the first icon reachable when it is too short (it scrolls). */
  .rail nav {
    --nav-gap: clamp(4px, 2dvh, var(--space-4));
    gap: var(--nav-gap);
    margin-inline: var(--space-2);
    padding: var(--space-3) var(--space-1);
    border-top: var(--border-w) solid var(--border);
  }
  .rail .section {
    max-height: 0;
    margin: 0 0 calc(-1 * var(--nav-gap));
    opacity: 0;
  }
  .rail nav .item,
  .rail nav .group {
    gap: 0;
    /* Shrink before the list scrolls, whatever the window's height. */
    flex: 0 1 40px;
    min-height: 24px;
    margin-top: 0;
    padding: 0 0 0 11px;
  }
  .rail nav .label,
  .rail nav .gcount {
    position: absolute;
    width: 0;
    overflow: hidden;
  }
  .rail nav .item > :global(svg),
  .rail nav .group > :global(svg) {
    width: 18px;
    height: 18px;
  }
  .rail {
    cursor: e-resize;
  }
  /* A scrollbar would take a sixth of the rail and push the icons off centre; it still scrolls. */
  .rail nav {
    scrollbar-width: none;
  }
  .rail .count {
    position: absolute;
    /* Sits on the top right corner of the centred icon. */
    top: var(--space-1);
    left: calc(50% + var(--space-1));
    min-width: var(--space-3);
    padding: 0 2px;
    font-size: var(--fs-badge);
    line-height: var(--space-3);
    text-align: center;
  }
  .rail footer {
    flex-wrap: nowrap;
    justify-content: flex-end;
    /* The same short divider as the one under the host. */
    margin-inline: var(--space-2);
    padding-inline: var(--space-1);
    flex-direction: column;
  }
  .rail .themes {
    display: none;
  }
  .rail .who {
    flex: none;
    min-width: 0;
  }

  /* Phone: off canvas until the top bar's button opens it. */
  aside.drawer {
    position: fixed;
    z-index: var(--z-modal);
    inset: 0 auto 0 0;
    width: min(var(--drawer-w), 85vw);
    visibility: hidden;
    transform: translateX(-100%);
    transition:
      transform var(--dur) var(--ease-out),
      visibility var(--dur);
  }
  aside.drawer.open {
    visibility: visible;
    transform: none;
    box-shadow: var(--shadow-pop);
    /* Visible from the first frame: a hidden element cannot take the focus. */
    transition: transform var(--dur) var(--ease-out);
  }
</style>

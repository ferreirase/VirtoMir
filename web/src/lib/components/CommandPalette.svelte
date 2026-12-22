<script lang="ts">
  import { t } from '../i18n.svelte'
  import { onMount } from 'svelte'
  import { live, isActive } from '../live.svelte'
  import { machineHref, router } from '../router.svelte'
  import { theme } from '../theme.svelte'
  import { toasts } from '../toast.svelte'
  import { api, errorText } from '../api'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import Search from '@lucide/svelte/icons/search'
  import Terminal from '@lucide/svelte/icons/terminal'
  import Monitor from '@lucide/svelte/icons/monitor'
  import HardDrive from '@lucide/svelte/icons/hard-drive'
  import Network from '@lucide/svelte/icons/network'
  import Play from '@lucide/svelte/icons/play'
  import Square from '@lucide/svelte/icons/square'
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw'

  let isOpen = $state(false)
  let query = $state('')
  let selectedIndex = $state(0)
  let inputEl = $state<HTMLInputElement | null>(null)

  export function open() {
    isOpen = true
    query = ''
    selectedIndex = 0
    setTimeout(() => inputEl?.focus(), 50)
  }

  export function close() {
    isOpen = false
  }

  onMount(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (isOpen) close()
        else open()
      } else if (e.key === 'Escape' && isOpen) {
        close()
      }
    }
    function onCustomOpen() {
      open()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('open-command-palette', onCustomOpen)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('open-command-palette', onCustomOpen)
    }
  })

  interface PaletteItem {
    id: string
    title: string
    category: 'VM' | 'Page' | 'Command'
    detail: string
    badge?: string
    run: () => void | Promise<void>
  }

  let domains = $derived(live.snapshot?.domains ?? [])

  let allItems = $derived.by((): PaletteItem[] => {
    const list: PaletteItem[] = []

    // 1. Pages
    const pages = [
      { path: '/', title: t('Overview'), detail: t('This host at a glance: load, memory, disks and history') },
      { path: '/machines', title: t('Machines'), detail: t('Every machine of this host') },
      { path: '/machines/new', title: t('New machine'), detail: t('Create a machine from an ISO, a cloud image or a disk') },
      { path: '/containers', title: t('Containers'), detail: t('Docker, Podman, containerd and LXC containers of this host') },
      { path: '/hypervisors', title: t('Other hypervisors'), detail: t('Incus, Cloud Hypervisor, Firecracker, crosvm, KubeVirt, Xen and bhyve') },
      { path: '/storage', title: t('Storage'), detail: t('Pools, disk images and ISOs') },
      { path: '/networks', title: t('Networks'), detail: t('Virtual networks, bridges and DHCP leases') },
      { path: '/backups', title: t('Backups'), detail: t('All backups, where they go and how long they are kept') },
      { path: '/alerts', title: t('Alerts'), detail: t('Open alerts, rules and notification channels') },
      { path: '/hardware', title: t('Hardware'), detail: t('PCI and USB devices, GPUs and passthrough') },
      { path: '/insights', title: t('Insights'), detail: t('When the host and its pools fill up, and machines sized too big or too small') },
      { path: '/reports', title: t('Reports'), detail: t('Capacity, inventory and backup reports') },
      { path: '/compliance', title: t('Compliance'), detail: t('Host security checks and the audit log') },
      { path: '/library', title: t('Content Library'), detail: t('ISOs, images and templates shared between hosts') },
      { path: '/activity', title: t('Activity'), detail: t('Who did what, and when') },
      { path: '/cluster', title: t('Cluster'), detail: t('Add hosts, high availability and resource pools') },
      { path: '/ceph', title: t('Ceph'), detail: t('Hyper-converged storage across hosts (experimental)') },
      { path: '/sdn', title: t('SDN'), detail: t('Virtual private networks with OVN (experimental)') },
      { path: '/physnet', title: t('Physical network'), detail: t('IP pools, dynamic DNS, BGP and SR-IOV') },
      { path: '/kubernetes', title: t('Kubernetes'), detail: t('Kubernetes clusters on machines (experimental)') },
      { path: '/baremetal', title: t('Bare metal'), detail: t('Install new hosts over the network (experimental)') },
      { path: '/projects', title: t('Projects'), detail: t('Tenants with their own quotas, pools and networks') },
      { path: '/catalog', title: t('Catalog'), detail: t('Blueprints people order machines from') },
      { path: '/account', title: t('Account'), detail: t('Your role, two-step sign-in and API tokens') },
      { path: '/settings', title: t('Host settings'), detail: t('Updates, sign-in, quotas, integrations and the host setup') },
    ]
    for (const p of pages) {
      list.push({
        id: `page-${p.path}`,
        title: p.title,
        category: 'Page',
        detail: p.detail,
        run: () => {
          router.navigate(p.path)
          close()
        },
      })
    }

    // 2. Virtual Machines
    for (const d of domains) {
      const active = isActive(d.state)
      list.push({
        id: `vm-${d.uuid}`,
        title: d.name,
        category: 'VM',
        detail: t('State: {state} · {vcpus} vCPU · {v} MB', { state: d.state, vcpus: d.vcpus, v: Math.round(d.memoryKiB / 1024) }),
        badge: active ? 'Running' : 'Stopped',
        run: () => {
          router.navigate(machineHref(d.uuid))
          close()
        },
      })

      // Action Commands
      if (!active) {
        list.push({
          id: `cmd-start-${d.uuid}`,
          title: `> start ${d.name}`,
          category: 'Command',
          detail: t('Power on virtual machine {name}', { name: d.name }),
          badge: 'Action',
          run: () => {
            close()
            live.act(d, 'start')
          },
        })
      } else {
        list.push({
          id: `cmd-reboot-${d.uuid}`,
          title: `> reboot ${d.name}`,
          category: 'Command',
          detail: t('ACPI reboot signal to {name}', { name: d.name }),
          badge: 'Action',
          run: () => {
            close()
            live.act(d, 'reboot')
          },
        })
        list.push({
          id: `cmd-stop-${d.uuid}`,
          title: `> shutdown ${d.name}`,
          category: 'Command',
          detail: t('Clean ACPI shutdown of {name}', { name: d.name }),
          badge: 'Action',
          run: () => {
            close()
            live.act(d, 'shutdown')
          },
        })
      }
    }

    // 3. Theme toggles
    list.push({
      id: 'theme-dark',
      title: '> theme dark',
      category: 'Command',
      detail: t('Switch to Matte Obsidian dark theme'),
      badge: 'Theme',
      run: () => {
        theme.set('dark')
        close()
      },
    })
    list.push({
      id: 'theme-light',
      title: '> theme light',
      category: 'Command',
      detail: t('Switch to Warm Limestone light theme'),
      badge: 'Theme',
      run: () => {
        theme.set('light')
        close()
      },
    })

    return list
  })

  let filteredItems = $derived.by(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems.slice(0, 15)
    return allItems
      .filter((i) => i.title.toLowerCase().includes(q) || i.detail.toLowerCase().includes(q) || i.category.toLowerCase().includes(q))
      .slice(0, 15)
  })

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      selectedIndex = (selectedIndex + 1) % Math.max(1, filteredItems.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      selectedIndex = (selectedIndex - 1 + filteredItems.length) % Math.max(1, filteredItems.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = filteredItems[selectedIndex]
      if (item) void item.run()
    }
  }

  // Arrow keys must not walk the selection out of view.
  let listEl = $state<HTMLUListElement | null>(null)
  $effect(() => {
    listEl?.children[selectedIndex]?.scrollIntoView({ block: 'nearest' })
  })

  $effect(() => {
    // Reset selection index when query changes
    if (query) selectedIndex = 0
  })
</script>

{#if isOpen}
  <div class="backdrop" onclick={close} role="presentation">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
      class="palette"
      role="dialog"
      aria-modal="true"
      aria-label={t('Command Palette')}
      tabindex="-1"
      onclick={(e) => e.stopPropagation()}
    >
      <header class="bar">
        <Search size={18} />
        <input
          bind:this={inputEl}
          bind:value={query}
          onkeydown={onKey}
          placeholder="Search machines and pages, or type > start, > shutdown, > theme…"
          spellcheck="false"
          autocomplete="off"
        />
        <button type="button" class="esc" onclick={close} aria-label={t('Close palette')}>{t('ESC')}</button>
      </header>

      <ul class="results" role="listbox" bind:this={listEl}>
        {#each filteredItems as item, idx (item.id)}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <li
            class="item"
            class:active={idx === selectedIndex}
            role="option"
            aria-selected={idx === selectedIndex}
            onmouseenter={() => (selectedIndex = idx)}
            onclick={() => void item.run()}
          >
            <span class="cat-badge">{item.category}</span>
            <div class="text">
              <span class="title">{item.title}</span>
              <span class="detail">{item.detail}</span>
            </div>
            {#if item.badge}
              <StatusBadge tone={item.badge === 'Running' ? 'ok' : item.badge === 'Action' ? 'info' : 'idle'} dot={item.category === 'VM'}>
                {item.badge}
              </StatusBadge>
            {/if}
          </li>
        {:else}
          <li class="empty">{t('No matching resources or commands.')}</li>
        {/each}
      </ul>

      <footer class="footer">
        <span><kbd>↑</kbd><kbd>↓</kbd> {t('Navigate')}</span>
        <span><kbd>↵</kbd> {t('Select')}</span>
        <span><kbd>{t('ESC')}</kbd> {t('Close')}</span>
        <span class="count">{filteredItems.length} results</span>
      </footer>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: var(--z-modal);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 12vh var(--space-4) var(--space-4);
    background: var(--scrim);
    animation: fade-in var(--dur-fast) var(--ease-out);
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
  .palette {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 640px;
    max-height: 100%;
    overflow: hidden;
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-lg);
    background: var(--surface-raised);
    box-shadow: var(--shadow-pop);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    border-bottom: var(--border-w) solid var(--border);
    color: var(--text-3);
  }
  .bar > :global(svg) {
    flex: none;
  }
  input {
    flex: 1;
    min-width: 0;
    height: var(--control-h);
    border: 0;
    outline: none;
    background: transparent;
    color: var(--text);
    font: inherit;
  }
  input::placeholder {
    color: var(--text-3);
    font-size: var(--fs-small);
  }
  .esc,
  kbd {
    padding: 0 var(--space-2);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-xs);
    background: var(--surface);
    color: var(--text-3);
    font-family: var(--font-mono);
    font-size: var(--fs-micro);
  }
  .esc {
    flex: none;
    height: var(--control-h-sm);
    cursor: pointer;
  }
  .esc:hover {
    color: var(--text);
  }
  .results {
    min-height: 0;
    max-height: 400px;
    margin: 0;
    padding: var(--space-2);
    overflow-y: auto;
    list-style: none;
  }
  .item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);
    cursor: pointer;
  }
  .item.active {
    background: var(--surface-selected);
  }
  .cat-badge {
    flex: none;
    width: 68px;
    color: var(--text-3);
    font-size: var(--fs-micro);
  }
  .text {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }
  .title {
    font-size: var(--fs-small);
    font-weight: var(--fw-medium);
  }
  .detail {
    overflow: hidden;
    color: var(--text-3);
    font-size: var(--fs-label);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .empty {
    padding: var(--space-6);
    color: var(--text-3);
    font-size: var(--fs-small);
    text-align: center;
  }
  .footer {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
    padding: var(--space-2) var(--space-4);
    border-top: var(--border-w) solid var(--border);
    color: var(--text-3);
    font-size: var(--fs-micro);
  }
  kbd {
    margin-right: var(--space-1);
  }
  .count {
    margin-left: auto;
  }
</style>

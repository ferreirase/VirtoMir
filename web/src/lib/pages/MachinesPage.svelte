<script lang="ts">
  import { t } from '../i18n.svelte'
  import { session } from '../session.svelte'
  import { live } from '../live.svelte'
  import { router } from '../router.svelte'
  import Plus from '@lucide/svelte/icons/plus'
  import Download from '@lucide/svelte/icons/download'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import MachineList, { type MachineScope } from '../components/MachineList.svelte'
  import { isActive } from '../live.svelte'

  // The counts follow the list below: every node of a cluster, or the one node picked there.
  let scope = $state<MachineScope>()
  let domains = $derived(scope?.domains ?? live.snapshot?.domains ?? [])
  let running = $derived(domains.filter((d) => isActive(d.state)))
  let paused = $derived(domains.filter((d) => d.state === 'paused'))
  let stopped = $derived(domains.filter((d) => !isActive(d.state) && d.state !== 'paused'))
</script>

<svelte:head><title>{t('Virtual Machines · VirtoMir')}</title></svelte:head>

<header class="page-head">
  <div>
    <h1>{t('Virtual Machines')}</h1>
    <div class="chips">
      {#if scope?.hostName}<StatusBadge tone="info" dot={false} title={t('Counts for this node only')}>{scope.hostName}</StatusBadge>{/if}
      <StatusBadge tone="ok" title={t('Running machines')}>{t('{n} running', { n: running.length })}</StatusBadge>
      {#if paused.length}
        <StatusBadge tone="warn" title={t('Paused machines')}>{t('{n} paused', { n: paused.length })}</StatusBadge>
      {/if}
      <StatusBadge title={t('Stopped machines')}>{t('{n} stopped', { n: stopped.length })}</StatusBadge>
      <StatusBadge dot={false} title={t('Total defined guests')}>{t('{n} in total', { n: domains.length })}</StatusBadge>
    </div>
  </div>
  <div class="head-right">
    <a class="ui-btn" href="/machines/import" onclick={router.link} title={t('Import OVA or disk image')}>
      <Download size={14} /> {t('Import image')}
    </a>
    {#if session.canCreate}
      <a class="ui-btn primary" href="/machines/new" onclick={router.link}>
        <Plus size={15} /> {t('New machine')}
      </a>
    {/if}
  </div>
</header>

<MachineList bind:scope />

<style>
  .chips {
    margin-top: var(--space-2);
  }
</style>

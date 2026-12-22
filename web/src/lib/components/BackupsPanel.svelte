<script lang="ts">
  import LoadError from '../ui/LoadError.svelte'
  import Skeleton from '../ui/Skeleton.svelte'
  import { t } from '../i18n.svelte'
  // The machine page's Backups tab: back up now, the machine's backups, its schedules.
  import Archive from '@lucide/svelte/icons/archive'
  import Card from '../ui/Card.svelte'
  import { api, errorText, type BackupInfo } from '../api'
  import { track } from '../jobs'
  import { session } from '../session.svelte'
  import { toasts } from '../toast.svelte'
  import BackupList from './BackupList.svelte'
  import SchedulesCard from './SchedulesCard.svelte'

  let { uuid, name, active, container = false }: { uuid: string; name: string; active: boolean; container?: boolean } = $props()

  let backups = $state<BackupInfo[] | null>(null)
  let dir = $state('')
  let error = $state('')
  let incremental = $state(true)

  async function load() {
    try {
      const r = await api.backups(uuid)
      backups = r.backups
      dir = r.dir
      error = ''
    } catch (e) {
      error = errorText(e)
    }
  }
  $effect(() => {
    void load()
  })

  let starting = $state(false)
  async function backupNow() {
    if (starting) return
    starting = true
    try {
      const job = await api.backupNow(uuid, incremental)
      track(job, { success: t('{name} backed up', { name }), onSuccess: () => void load() })
    } catch (e) {
      toasts.push({ kind: 'error', title: t('Backup not started'), detail: errorText(e) })
    } finally {
      starting = false
    }
  }
</script>

<SchedulesCard {uuid} />

<Card title={t('Backups')}>
  <div class="head">
    <p class="muted">
      {t('Stored in')} <span class="mono">{dir || '…'}</span>.
      {container ? (active ? t('Its files are packed into one archive. The container is paused meanwhile, or only for a moment where its folder is on btrfs or ZFS.') : t('Its files are packed into one archive.')) : active ? 'Backing up a running machine does not stop it.' : t('The machine is off: its disks are copied as they are.')}
    </p>
    <div class="now">
      <button class="ui-btn primary" disabled={!session.can('operator') || starting} title={session.why('operator')} onclick={backupNow}>
        <Archive size={15} /> {t('Back up now')}
      </button>
      {#if !container}
      <label class="ui-switch" title={t('A running machine with qcow2 disks copies only what changed since its previous backup; otherwise the backup is full.')}>
        <input type="checkbox" bind:checked={incremental} /> {t('Only what changed')}
      </label>
      {/if}
    </div>
  </div>
  {#if error}
    <LoadError error={error} retry={load} />
  {:else if backups === null}
    <Skeleton />
  {:else if backups.length === 0}
    <p class="empty">{t('No backups yet. Back up now, or turn on automatic backups above.')}</p>
  {:else}
    <BackupList {backups} onchange={load} />
  {/if}
</Card>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    margin-bottom: var(--space-3);
  }
  .now {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--space-2);
  }
  .muted,
  .empty {
    margin: 0;
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .empty {
    margin-top: var(--space-2);
    font-size: var(--fs-small);
  }
</style>

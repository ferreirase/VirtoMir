<script lang="ts">
  import LoadError from '../ui/LoadError.svelte'
  import Skeleton from '../ui/Skeleton.svelte'
  import { t } from '../i18n.svelte'
  import { session } from '../session.svelte'
  // Snapshot tree of one machine: take, revert to and delete snapshots.
  import Camera from '@lucide/svelte/icons/camera'
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw'
  import Trash from '@lucide/svelte/icons/trash'
  import MemoryStick from '@lucide/svelte/icons/memory-stick'
  import { api, errorText, type SnapshotInfo } from '../api'
  import { toasts } from '../toast.svelte'
  import ConfirmButton from './ConfirmButton.svelte'
  import ConfirmDialog from '../ui/ConfirmDialog.svelte'
  import Card from '../ui/Card.svelte'
  import Button from '../ui/Button.svelte'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import { router } from '../router.svelte'

  let { uuid, active, container = false, onchange }: { uuid: string; active: boolean; container?: boolean; onchange: () => void } = $props()
  let unsupported = $state('')

  let snaps = $state<SnapshotInfo[] | null>(null)
  let error = $state('')
  let name = $state('')
  let description = $state('')
  let busy = $state(false)

  async function load() {
    try {
      snaps = await api.snapshots(uuid)
      if (container) unsupported = await api.snapshotsUnsupported(uuid)
      error = ''
    } catch (e) {
      error = errorText(e)
    }
  }
  $effect(() => {
    void load()
  })

  async function take(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    try {
      const res = await api.createSnapshot(uuid, name.trim(), description.trim())
      toasts.push({ kind: 'info', title: t('Snapshot {name} taken', { name: res.name }) })
      name = ''
      description = ''
      await load()
    } catch (err) {
      toasts.push({ kind: 'error', title: t('Snapshot failed'), detail: errorText(err) })
    } finally {
      busy = false
    }
  }

  // Deleting asks first; a failure stays in that dialog.
  let doomed = $state<string | null>(null)
  async function remove() {
    if (!doomed) return
    await api.deleteSnapshot(uuid, doomed)
    toasts.push({ kind: 'info', title: t('Snapshot {name} deleted', { name: doomed }) })
    await load()
  }

  // Depth-first order with indentation from the parent links.
  interface Row {
    s: SnapshotInfo
    depth: number
  }
  let rows = $derived.by((): Row[] => {
    if (!snaps) return []
    const byParent = new Map<string, SnapshotInfo[]>()
    const names = new Set(snaps.map((s) => s.name))
    for (const s of snaps) {
      const p = s.parent && names.has(s.parent) ? s.parent : ''
      byParent.set(p, [...(byParent.get(p) ?? []), s])
    }
    const out: Row[] = []
    const walk = (parent: string, depth: number) => {
      for (const s of (byParent.get(parent) ?? []).sort((a, b) => a.created - b.created)) {
        out.push({ s, depth })
        walk(s.name, depth + 1)
      }
    }
    walk('', 0)
    return out
  })

  const when = (t: number) =>
    t ? new Date(t * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : ''
  const STATE: Record<string, string> = { running: 'taken while running', paused: 'taken while paused', shutoff: 'taken while off' }
</script>

<Card>
  <form class="take" onsubmit={take}>
    <div class="fields">
      <input class="ui-input" bind:value={name} placeholder={t('Name (optional, e.g. before-upgrade)')} pattern="[A-Za-z0-9][A-Za-z0-9._+-]*" spellcheck="false" />
      <input class="ui-input" bind:value={description} placeholder={t('Note (optional)')} />
    </div>
    <button class="ui-btn primary" disabled={busy || !!unsupported || !session.can('operator')} title={session.why('operator')}><Camera size={15} /> {busy ? 'Taking…' : t('Take snapshot')}</button>
  </form>
  {#if container}
    <p class="hint">{unsupported || (active ? t('The container is paused for the moment of the snapshot. Its memory is not saved.') : t('Saves the files as they are now.'))}</p>
  {:else}
  <p class="hint">
    {t('{v} Snapshots of qcow2 disks are stored inside the image.', { v: active
      ? 'The machine keeps running. Its memory is saved too, so reverting brings it back exactly as it is now.'
      : 'Saves the disks as they are now.' })}
    <a href="#backups" onclick={(e) => (e.preventDefault(), router.navigate(location.pathname + '#backups', { replace: true }))}>{t('Take them automatically →')}</a>
  </p>
  {/if}

  {#if error}
    <LoadError error={error} retry={load} />
  {:else if snaps === null}
    <Skeleton />
  {:else if rows.length === 0}
    <p class="empty">{t('No snapshots yet. Take one before risky changes, then return to it in one click.')}</p>
  {:else}
    <div class="tree-header">
      <h2 class="t-card-title">{t('Snapshot tree')}</h2>
      <span>{t('{length} SNAPSHOT(S) CAPTURED', { length: rows.length })}</span>
    </div>
    <ol class="tree">
      {#each rows as { s, depth } (s.name)}
        <li class="snap" class:current={s.current} style:--d={depth}>
          <div class="branch-guide" aria-hidden="true" style:width="{depth * 20}px"></div>
          <span class="node" aria-hidden="true"></span>
          <div class="info">
            <span class="name">
              <strong>{s.name}</strong>
              {#if s.current}<StatusBadge tone="info" title={t('The machine was last reverted to or created from this snapshot')}>{t('● You are here').replace(/^●\s*/, '')}</StatusBadge>{/if}
              {#if s.memory}<StatusBadge tone="ok" dot={false} title={t('Includes memory: reverting resumes the running machine')}>{t('with memory')}</StatusBadge>{/if}
            </span>
            <span class="meta">{when(s.created)} · {STATE[s.state] ?? s.state}{s.location === 'external' ? ' · external' : ''}</span>
            {#if s.description}<span class="desc">{s.description}</span>{/if}
          </div>
          <div class="acts">
            <ConfirmButton
              label={t('Revert')}
              confirm={t('Go back? A safety snapshot is taken first')}
              icon={RotateCcw}
              disabled={!session.can('operator')}
              title={session.why('operator') || t('The current state is kept as a safety snapshot first, so you can come back to it.')}
              failure={t('Could not revert to {name}', { name: s.name })}
              run={async () => {
                const r = await api.revertSnapshot(uuid, s.name)
                toasts.push({
                  kind: r.safetySnapshot ? 'info' : 'warn',
                  title: t('Reverted to {name}', { name: s.name }),
                  detail: r.safetySnapshot ? t('The state before is kept as {safety}.', { safety: r.safetySnapshot }) : r.safetyNote,
                })
                await load()
                onchange()
              }}
            />
            <Button size="sm" variant="ghost" disabled={!session.can('admin')} title={session.why('admin')} onclick={() => (doomed = s.name)}><Trash size={14} /> {t('Delete')}</Button>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</Card>

<ConfirmDialog
  bind:open={() => doomed !== null, (open) => { if (!open) doomed = null }}
  title={t('Delete snapshot?')}
  confirm={t('Delete')}
  danger
  run={remove}
>
  <strong class="mono">{doomed}</strong>
</ConfirmDialog>

<style>
  .take {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .fields {
    display: grid;
    flex: 1;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }
  .hint {
    margin: var(--space-2) 0 var(--space-4);
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .hint a {
    color: var(--accent);
    text-decoration: none;
  }
  .empty {
    color: var(--text-3);
    font-size: var(--fs-small);
  }
  .empty {
    padding: var(--space-6) 0 var(--space-3);
    text-align: center;
  }
  .tree-header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }
  .tree-header h2 {
    margin: 0;
  }
  .tree-header span {
    color: var(--text-3);
    font-size: var(--fs-micro);
  }
  .tree {
    margin: 0;
    padding: 0;
    border-top: var(--border-w) solid var(--border);
    list-style: none;
  }
  .snap {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) 0 var(--space-3) calc(var(--d) * var(--space-6));
    border-bottom: var(--border-w) solid var(--border-subtle);
  }
  .snap:last-child {
    border-bottom: 0;
  }
  .node {
    flex: none;
    width: 10px;
    height: 10px;
    border: var(--focus-w) solid var(--border-strong);
    border-radius: 50%;
  }
  .current .node {
    border-color: var(--accent);
    background: var(--accent);
  }
  .info {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }
  .name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    font-family: var(--font-mono);
    font-size: var(--fs-small);
    overflow-wrap: anywhere;
  }
  .meta,
  .desc {
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .desc {
    color: var(--text-2);
  }
  .acts {
    display: flex;
    gap: var(--space-1);
  }
  @media (max-width: 760px) {
    .take {
      flex-direction: column;
      align-items: stretch;
    }
    .fields {
      grid-template-columns: 1fr;
    }
    .snap {
      flex-wrap: wrap;
    }
    .acts {
      width: 100%;
      padding-left: var(--space-6);
    }
  }
</style>

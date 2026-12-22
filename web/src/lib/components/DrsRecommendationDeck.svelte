<script lang="ts">
  import { onMount } from 'svelte'
  import X from '@lucide/svelte/icons/x'
  import { ent, type DRSStatus, type DRSRecommendation, type AffinityRule, type DRSMode, type ClusterDomainSummary } from '../enterprise'
  import { errorText } from '../api'
  import { plural } from '../format'
  import { toasts } from '../toast.svelte'
  import { track } from '../jobs'
  import { t } from '../i18n.svelte'
  import Dialog from './Dialog.svelte'
  import Card from '../ui/Card.svelte'
  import Button from '../ui/Button.svelte'
  import Select from '../ui/Select.svelte'
  import StatusBadge from '../ui/StatusBadge.svelte'
  import ConfirmDialog from '../ui/ConfirmDialog.svelte'

  const MODE_HINTS: Record<DRSMode, string> = $derived({
    manual: t('DRS only recommends; you apply each move.'),
    partially_automated: t('New machines are suggested the best host; moves stay recommendations.'),
    fully_automated: t('Every 5 minutes each host live-migrates one of its own machines when the cluster is out of balance (never the same machine twice within 30 minutes).'),
  })

  let status = $state<DRSStatus | null>(null)
  let loading = $state(false)
  let applying = $state<string | null>(null)

  // Rule dialog state
  let showRuleDialog = $state(false)
  let newRuleName = $state('')
  let newRuleKind = $state<'vm_anti_affinity' | 'vm_affinity' | 'vm_host_affinity'>('vm_anti_affinity')
  let newRuleMandatory = $state(true)
  let newRuleDomains = $state<string[]>([])
  let newRuleTargetHost = $state('')
  // Machines to pick from, by name (nobody types a UUID).
  let inventory = $state<ClusterDomainSummary[]>([])
  let vmFilter = $state('')
  let pickable = $derived(
    inventory
      .filter((m) => !vmFilter.trim() || `${m.name} ${m.hostName}`.toLowerCase().includes(vmFilter.trim().toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name)),
  )
  const KIND_LABEL = $derived({
    vm_anti_affinity: t('Keep apart'),
    vm_affinity: t('Keep together'),
    vm_host_affinity: t('Keep on {host}'),
  })

  async function openRuleDialog() {
    showRuleDialog = true
    newRuleTargetHost ||= status?.hosts[0]?.id ?? ''
    try {
      inventory = await ent.clusterInventoryMachines()
    } catch (e) {
      toasts.push({ kind: 'error', title: t('Could not list the machines'), detail: errorText(e) })
    }
  }

  function toggleDomain(uuid: string) {
    newRuleDomains = newRuleDomains.includes(uuid) ? newRuleDomains.filter((u) => u !== uuid) : [...newRuleDomains, uuid]
  }

  // A name nobody has to think up: what the rule does, with the machines it is about.
  let suggestedName = $derived.by(() => {
    const names = newRuleDomains.map((u) => inventory.find((m) => m.uuid === u)?.name).filter(Boolean)
    if (!names.length) return ''
    const host = status?.hosts.find((h) => h.id === newRuleTargetHost)?.name ?? ''
    const what = KIND_LABEL[newRuleKind].replace('{host}', host)
    return `${what}: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` +${names.length - 3}` : ''}`
  })
  let ruleProblem = $derived(
    newRuleDomains.length === 0
      ? t('Pick the machines this rule is about.')
      : newRuleKind !== 'vm_host_affinity' && newRuleDomains.length < 2
        ? t('Pick at least two machines to keep apart or together.')
        : newRuleKind === 'vm_host_affinity' && !newRuleTargetHost
          ? t('Pick the host.')
          : '',
  )

  async function load() {
    try {
      loading = true
      status = await ent.drsStatus()
    } catch {
      // DRS might not be enabled
    } finally {
      loading = false
    }
  }

  async function updateMode(mode: DRSMode) {
    if (!status) return
    try {
      await ent.saveDRSConfig({
        enabled: status.enabled,
        mode,
        thresholdStdDev: status.thresholdStdDev || 15.0,
      })
      toasts.push({ kind: 'info', title: t('DRS mode updated to {mode}', { mode }) })
      await load()
    } catch (e) {
      toasts.push({ kind: 'error', title: t('That did not work'), detail: errorText(e) })
    }
  }

  // Machines whose move is running: their card stays hidden until the move ends.
  let moving = $state<Set<string>>(new Set())
  let shownRecs = $derived((status?.recommendations ?? []).filter((r) => !moving.has(r.domainUuid)))

  async function applyRecommendation(rec: DRSRecommendation) {
    try {
      applying = rec.id
      const res = await ent.applyDRSRecommendation(rec.id)
      // The move is a background job: follow it (it shows in Tasks too) and look again when it ends.
      const job = 'state' in res && 'id' in res ? res : 'job' in res ? res.job : undefined
      const jobHost = 'jobHost' in res ? res.jobHost : undefined
      const done = () => {
        moving.delete(rec.domainUuid)
        moving = new Set(moving)
        void load()
      }
      if (job?.id) {
        moving = new Set(moving).add(rec.domainUuid)
        track(job, {
          success: t('{vm} now runs on {host}', { vm: rec.domainName, host: rec.targetName }),
          host: jobHost,
          onSuccess: done,
          onFailure: done,
        })
      } else {
        toasts.push({ kind: 'info', title: ('message' in res && res.message) || t('Live migration initiated') })
        await load()
      }
    } catch (e) {
      toasts.push({ kind: 'error', title: t('That did not work'), detail: errorText(e) })
    } finally {
      applying = null
    }
  }

  async function handleAddRule() {
    if (ruleProblem) return
    try {
      await ent.addDRSRule({
        name: newRuleName.trim() || suggestedName,
        kind: newRuleKind,
        mandatory: newRuleMandatory,
        domains: newRuleDomains,
        targetHost: newRuleKind === 'vm_host_affinity' ? newRuleTargetHost : undefined,
      })
      toasts.push({ kind: 'info', title: t('Affinity rule created') })
      showRuleDialog = false
      newRuleName = ''
      newRuleDomains = []
      vmFilter = ''
      await load()
    } catch (e) {
      toasts.push({ kind: 'error', title: t('That did not work'), detail: errorText(e) })
    }
  }

  // Deleting a rule asks first; a failure stays in that dialog.
  let doomed = $state<AffinityRule | null>(null)
  async function deleteRule() {
    if (!doomed) return
    await ent.deleteDRSRule(doomed.id)
    toasts.push({ kind: 'info', title: t('Rule deleted') })
    await load()
  }

  onMount(() => {
    void load()
    // The balance follows the live load: look again now and then, quietly.
    const iv = setInterval(() => void load(), 10_000)
    return () => clearInterval(iv)
  })
</script>

{#if status && status.enabled}
  <div data-testid="drs-deck">
    <Card title={t('DRS (Distributed Resource Scheduler)')} subtitle={t('Cluster workload balancing & affinity governance')}>
      {#snippet actions()}<Button size="sm" onclick={openRuleDialog}>+ {t('Add Rule')}</Button>{/snippet}

      <div class="mode">
      <Select
        label={t('Automation:')}
        value={status!.mode}
        hint={MODE_HINTS[status!.mode]}
        options={[
          { value: 'manual', label: t('Manual (Recommendations Only)') },
          { value: 'partially_automated', label: t('Partially Automated') },
          { value: 'fully_automated', label: t('Fully Automated') },
        ]}
        onchange={(e) => updateMode(e.currentTarget.value as DRSMode)}
      />
      </div>

      <dl class="balance">
        <div class="score">
          <dt>{t('Cluster Balance Score')}</dt>
          <dd class:optimal={(status!.balanceScore ?? 0) >= 80} class:poor={(status!.balanceScore ?? 0) < 60}>{(status!.balanceScore ?? 0).toFixed(0)}%</dd>
        </div>
        <div><dt>{t('CPU Skew (StdDev):')}</dt><dd>±{(status!.cpuStdDev ?? 0).toFixed(1)}%</dd></div>
        <div><dt>{t('RAM Skew (StdDev):')}</dt><dd>±{(status!.memStdDev ?? 0).toFixed(1)}%</dd></div>
        <div><dt>{t('Threshold:')}</dt><dd>±{(status!.thresholdStdDev ?? 0).toFixed(1)}%</dd></div>
      </dl>

      <h3>
        {t('Optimization Recommendations')}
        {#if shownRecs.length > 0}<StatusBadge tone="info" dot={false}>{shownRecs.length}</StatusBadge>{/if}
      </h3>
      {#if shownRecs.length === 0}
        <p class="muted">{t('Cluster is optimally balanced. No migrations recommended.')}</p>
      {:else}
        <ul>
          {#each shownRecs as rec (rec.id)}
            <li class="rec-row">
              <div class="info">
                <span><strong>{rec.domainName}</strong> {rec.sourceName} → {rec.targetName}</span>
                <span class="muted">{rec.reason}</span>
                <span class="meta">
                  <span class="stars" title={t('{n} of 5 priority', { n: rec.priority })}>{'★'.repeat(rec.priority)}{'☆'.repeat(5 - rec.priority)}</span>
                  <span class="gain">+{rec.expectedGain}% {t('balance')}</span>
                </span>
              </div>
              <Button size="sm" variant="primary" loading={applying === rec.id} onclick={() => applyRecommendation(rec)}>
                {applying === rec.id ? t('Migrating…') : t('1-Click Apply')}
              </Button>
            </li>
          {/each}
        </ul>
      {/if}

      {#if status!.rules.length > 0}
        <h3>{t('Affinity & Anti-Affinity Rules')}</h3>
        <ul>
          {#each status!.rules as rule (rule.id)}
            <li class="rec-row">
              <StatusBadge tone={rule.kind === 'vm_anti_affinity' ? 'warn' : 'info'} dot={false}>
                {rule.kind === 'vm_anti_affinity' ? t('Keep apart') : rule.kind === 'vm_affinity' ? t('Keep together') : t('Host')}
              </StatusBadge>
              <span class="info"><strong>{rule.name}</strong> <span class="muted">({plural(rule.domains.length, 'machine')})</span></span>
              <Button size="sm" variant="ghost" label={t('Delete rule')} onclick={() => (doomed = rule)}><X size={14} /></Button>
            </li>
          {/each}
        </ul>
      {/if}
    </Card>
  </div>
{/if}

<ConfirmDialog
  bind:open={() => doomed !== null, (open) => { if (!open) doomed = null }}
  title={t('Delete rule')}
  confirm={t('Delete rule')}
  danger
  run={deleteRule}
>
  <strong>{doomed?.name}</strong>
</ConfirmDialog>

<!-- New Rule Dialog -->
<Dialog
  open={showRuleDialog}
  title={t('New Affinity / Anti-Affinity Rule')}
  onclose={() => (showRuleDialog = false)}
>
  <Select
    label={t('Constraint Type')}
    bind:value={newRuleKind}
    options={[
      { value: 'vm_anti_affinity', label: t('VM-VM Anti-Affinity (Separate Hosts)') },
      { value: 'vm_affinity', label: t('VM-VM Affinity (Collocate on Same Host)') },
      { value: 'vm_host_affinity', label: t('VM-Host Affinity (Pin to Specific Host)') },
    ]}
  />

  {#if newRuleKind === 'vm_host_affinity'}
    <Select label={t('Host')} bind:value={newRuleTargetHost} options={(status?.hosts ?? []).map((h) => ({ value: h.id, label: h.name }))} />
  {/if}

  <div class="vm-pick">
    <span class="pick-head">{t('Machines')} <span class="muted">{t('{n} selected', { n: newRuleDomains.length })}</span></span>
    {#if inventory.length > 8}<input class="ui-input" type="search" placeholder={t('Filter machines…')} bind:value={vmFilter} />{/if}
    <div class="pick-list">
      {#each pickable as vm (vm.uuid)}
        <label class="pick-item">
          <input type="checkbox" checked={newRuleDomains.includes(vm.uuid)} onchange={() => toggleDomain(vm.uuid)} />
          <span>{vm.name}</span>
          <span class="muted">{vm.hostName}</span>
        </label>
      {:else}
        <p class="muted">{t('No machines found.')}</p>
      {/each}
    </div>
  </div>

  <label class="ui-field">
    <span class="label">{t('Name')} {t('(optional)')}</span>
    <input class="ui-input" type="text" bind:value={newRuleName} placeholder={suggestedName || t('Named after the machines')} />
  </label>

  <label class="pick-item">
    <input type="checkbox" bind:checked={newRuleMandatory} />
    <span>{t('Strict Mandatory Rule (Hard constraint)')}</span>
  </label>

  {#snippet footer()}
    {#if ruleProblem}<span class="muted">{ruleProblem}</span>{/if}
    <Button variant="ghost" onclick={() => (showRuleDialog = false)}>{t('Cancel')}</Button>
    <Button variant="primary" onclick={handleAddRule} disabled={!!ruleProblem}>{t('Create Rule')}</Button>
  {/snippet}
</Dialog>

<style>
  .mode {
    max-width: 360px;
  }
  .balance {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-6);
    margin: var(--space-4) 0;
  }
  dt,
  .muted {
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  dd {
    margin: 0;
    font-family: var(--font-mono);
    font-weight: var(--fw-medium);
  }
  .score dd {
    font-size: var(--fs-page-title);
  }
  .optimal {
    color: var(--ok);
  }
  .poor {
    color: var(--danger);
  }
  h3 {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-4) 0 var(--space-1);
    font-size: var(--fs-small);
  }
  p {
    margin: 0;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) 0;
    border-bottom: var(--border-w) solid var(--border-subtle);
    font-size: var(--fs-small);
  }
  li:last-child {
    border-bottom: 0;
  }
  .info {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
  }
  .meta {
    display: flex;
    gap: var(--space-3);
    font-size: var(--fs-label);
  }
  .stars {
    color: var(--warn);
  }
  .gain {
    color: var(--ok);
    font-family: var(--font-mono);
  }
  .vm-pick {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  .pick-head {
    font-size: var(--fs-label);
    font-weight: var(--fw-medium);
  }
  .pick-list {
    max-height: 220px;
    overflow: auto;
    padding: var(--space-1) var(--space-3);
    border: var(--border-w) solid var(--border);
    border-radius: var(--radius-sm);
  }
  .pick-item {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-1) 0;
    font-size: var(--fs-small);
  }
</style>

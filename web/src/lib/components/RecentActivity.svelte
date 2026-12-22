<script lang="ts">
  // The last changes on this host (who did what, how long ago), for the overview.
  import { onMount } from 'svelte'
  import Card from '../ui/Card.svelte'
  import { api, type ActivityEntry } from '../api'
  import { describe } from '../activity'
  import { ago } from '../format'
  import { t } from '../i18n.svelte'
  import { live } from '../live.svelte'
  import { router } from '../router.svelte'

  let entries = $state<ActivityEntry[] | null>(null)
  let now = $state(Date.now())
  let names = $derived(new Map((live.snapshot?.domains ?? []).map((d) => [d.uuid, d.name])))

  async function load() {
    try {
      // Changes only: sign-ins and reads are not news.
      entries = (await api.activity({ limit: 40 })).filter((e) => e.method !== 'GET' && !e.path.startsWith('/api/v1/auth/')).slice(0, 10)
    } catch {
      entries = []
    }
    now = Date.now()
  }
  onMount(() => {
    void load()
    const id = setInterval(load, 15000)
    return () => clearInterval(id)
  })
</script>

<Card title={t('Recent changes')}>
  {#snippet actions()}<a class="all" href="/activity" onclick={router.link}>{t('All activity')}</a>{/snippet}
  {#if entries && entries.length === 0}
    <p class="muted">{t('Nothing changed lately.')}</p>
  {:else}
    <ul>
      {#each entries ?? [] as e (e.time + e.path)}
        {@const d = describe(e, names)}
        <li class:failed={e.status >= 400}>
          <span class="who">{e.user || t('someone')}</span>
          <span class="what">{d.before}{#if d.machineName}<strong>{d.machineName}</strong>{/if}{d.after}</span>
          <span class="when">{ago(now - Date.parse(e.time))}</span>
          {#if e.status >= 400 && e.error}<span class="why">{t('Failed: {error}', { error: e.error })}</span>{/if}
        </li>
      {/each}
    </ul>
  {/if}
</Card>

<style>
  .all {
    font-size: var(--fs-label);
  }
  ul {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: var(--space-2);
    padding: var(--space-2) 0;
    border-bottom: var(--border-w) solid var(--border-subtle);
    font-size: var(--fs-small);
  }
  li:last-child {
    border-bottom: 0;
  }
  li.failed .what,
  .why {
    color: var(--danger);
  }
  .why {
    grid-column: 2 / -1;
    font-size: var(--fs-label);
    overflow-wrap: anywhere;
  }
  .who {
    font-weight: var(--fw-semibold);
  }
  .what {
    overflow-wrap: anywhere;
  }
  .when,
  .muted {
    margin: 0;
    color: var(--text-3);
    font-size: var(--fs-label);
    white-space: nowrap;
  }
</style>

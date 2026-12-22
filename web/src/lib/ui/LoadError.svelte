<script lang="ts">
  // A load that failed: what happened, and a button to try it again.
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import { t } from '../i18n.svelte'

  let { error, retry }: { error: string; retry: () => unknown } = $props()
  let busy = $state(false)

  async function again() {
    busy = true
    try {
      await retry()
    } finally {
      busy = false
    }
  }
</script>

<div class="ui-error-box load-error" role="alert">
  <span>{error}</span>
  <button type="button" class="ui-btn sm" disabled={busy} onclick={again}><RefreshCw size={13} /> {t('Try again')}</button>
</div>

<style>
  .load-error {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }
</style>

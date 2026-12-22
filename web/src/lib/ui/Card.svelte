<script lang="ts">
  // Header (title, subtitle, actions), body and footer. Fills its grid cell: add col-* via class.
  import type { Snippet } from 'svelte'

  interface Props {
    title?: string
    subtitle?: string
    actions?: Snippet
    footer?: Snippet
    /** No body padding, for tables and lists that reach the edges. */
    flush?: boolean
    class?: string
    children: Snippet
  }
  let { title, subtitle, actions, footer, flush = false, class: extra, children }: Props = $props()
</script>

<section class={['ui-panel', 'card', extra]}>
  {#if title || actions}
    <header>
      <div class="titles">
        {#if title}<h2 class="t-card-title">{title}</h2>{/if}
        {#if subtitle}<p>{subtitle}</p>{/if}
      </div>
      {#if actions}<div class="actions">{@render actions()}</div>{/if}
    </header>
  {/if}
  <div class="body" class:flush>{@render children()}</div>
  {#if footer}<footer>{@render footer()}</footer>{/if}
</section>

<style>
  .card {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-4) var(--card-pad) 0;
  }
  .titles {
    min-width: 0;
  }
  h2 {
    margin: 0;
    overflow-wrap: anywhere;
  }
  p {
    margin: 0;
    color: var(--text-3);
    font-size: var(--fs-label);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .body {
    flex: 1;
    min-width: 0;
    padding: var(--card-pad);
  }
  .body.flush {
    padding: var(--space-3) 0 0;
    overflow-x: auto;
  }
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
    padding: var(--space-3) var(--card-pad);
    border-top: var(--border-w) solid var(--border);
  }
</style>
